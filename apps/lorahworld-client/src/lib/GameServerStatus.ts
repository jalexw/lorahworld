import {
  DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE,
  GAME_SERVER_HEALTHCHECK_ROUTE,
  NGINX_HEALTHCHECK_ROUTE,
} from "@lorahworld/common/GameServerHttpRoutes";

/**
 * Where in the stack the game server URL is healthy, as seen from the
 * browser. Derived by probing three healthcheck endpoints on the game server
 * origin, each answered by a different layer of the production stack:
 *
 * - `online`      — the game server app answered its healthcheck.
 * - `updating`    — the app did not answer, but the deploy webhook sidecar
 *                   reports a deploy running/queued: the server is
 *                   restarting onto new code and should return shortly.
 * - `app_down`    — the app did not answer, no deploy is running, but some
 *                   layer on the host (nginx or the sidecar) did answer:
 *                   the VM is up, the game server itself is down.
 * - `unreachable` — nothing on the origin answered: the VM is down, the URL
 *                   is wrong, or the network is unreachable.
 */
export type GameServerStatus = "online" | "updating" | "app_down" | "unreachable";

export interface GameServerStatusCheckOptions {
  /** Injectable for tests; defaults to the global `fetch`. */
  fetchFn?: typeof fetch;
  /** Per-probe timeout. Defaults to 5000ms. */
  timeoutMs?: number;
}

interface ProbeResult {
  /** The origin produced a readable HTTP response (any status). */
  responded: boolean;
  /** Responded with 2xx and a JSON body of `{ status: "ok", ... }`. */
  healthy: boolean;
  body: unknown;
}

const UNREACHABLE_PROBE: ProbeResult = { responded: false, healthy: false, body: null };

async function probe(
  url: URL,
  fetchFn: typeof fetch,
  timeoutMs: number,
): Promise<ProbeResult> {
  try {
    const response = await fetchFn(url.toString(), {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // Non-JSON body (e.g. an HTML error page): still counts as a response.
    }
    const healthy =
      response.ok &&
      typeof body === "object" &&
      body !== null &&
      "status" in body &&
      (body as { status: unknown }).status === "ok";
    return { responded: true, healthy, body };
  } catch {
    // Network failure, timeout, or a CORS-opaque error response.
    return UNREACHABLE_PROBE;
  }
}

function isDeployActive(updaterBody: unknown): boolean {
  if (typeof updaterBody !== "object" || updaterBody === null) return false;
  if (!("deploy" in updaterBody)) return false;
  const deploy = (updaterBody as { deploy: unknown }).deploy;
  if (typeof deploy !== "object" || deploy === null) return false;
  const { state, queued } = deploy as { state?: unknown; queued?: unknown };
  return state === "running" || queued === true;
}

/**
 * Probe a game server origin's healthcheck endpoints and classify how healthy
 * it is (see {@link GameServerStatus}). All three probes run concurrently;
 * individual failures are part of the classification, so this never throws.
 *
 * Works against a bare game server too (local dev without nginx or the
 * deploy webhook): the extra probes simply report unreachable/404 and the
 * result comes from the app healthcheck alone.
 *
 * @param game_server_url Base URL of the game server (e.g. `http://host:4269`).
 */
export async function checkGameServerStatus(
  game_server_url: string,
  options: GameServerStatusCheckOptions = {},
): Promise<GameServerStatus> {
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? 5_000;

  let gameHealthUrl: URL;
  let updaterHealthUrl: URL;
  let nginxHealthUrl: URL;
  try {
    gameHealthUrl = new URL(GAME_SERVER_HEALTHCHECK_ROUTE, game_server_url);
    updaterHealthUrl = new URL(DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE, game_server_url);
    nginxHealthUrl = new URL(NGINX_HEALTHCHECK_ROUTE, game_server_url);
  } catch {
    return "unreachable";
  }

  const [game, updater, nginx] = await Promise.all([
    probe(gameHealthUrl, fetchFn, timeoutMs),
    probe(updaterHealthUrl, fetchFn, timeoutMs),
    probe(nginxHealthUrl, fetchFn, timeoutMs),
  ]);

  if (game.healthy) {
    return "online";
  }
  if (updater.healthy && isDeployActive(updater.body)) {
    return "updating";
  }
  if (game.responded || updater.responded || nginx.responded) {
    return "app_down";
  }
  return "unreachable";
}
