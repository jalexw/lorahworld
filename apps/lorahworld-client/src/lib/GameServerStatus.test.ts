import { describe, expect, test } from "bun:test";
import {
  DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE,
  GAME_SERVER_HEALTHCHECK_ROUTE,
  NGINX_HEALTHCHECK_ROUTE,
} from "@lorahworld/common/GameServerHttpRoutes";
import { checkGameServerStatus } from "./GameServerStatus";

const BASE_URL = "https://game.example.com";

/**
 * Build a fetch stub answering per healthcheck route. A missing entry
 * simulates a network-level failure (fetch rejects), which is also how the
 * browser surfaces CORS-opaque error responses.
 */
function fetchStub(
  routes: Partial<Record<string, () => Response>>,
): typeof fetch {
  return (async (input: string | URL | Request): Promise<Response> => {
    const { pathname } = new URL(
      input instanceof Request ? input.url : input.toString(),
    );
    const respond = routes[pathname];
    if (!respond) {
      throw new TypeError(`fetch failed: ${pathname}`);
    }
    return respond();
  }) as typeof fetch;
}

const ok = (): Response => Response.json({ status: "ok" });
const updaterHealth =
  (state: "idle" | "running", queued = false) =>
  (): Response =>
    Response.json({ status: "ok", deploy: { state, queued } });
/** nginx's @upstream_down stand-in for a dead proxied upstream. */
const upstreamDown = (): Response =>
  Response.json({ status: "unreachable" }, { status: 503 });

describe("checkGameServerStatus", () => {
  test("healthy game server is online", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: ok,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: updaterHealth("idle"),
        [NGINX_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("online");
  });

  test("bare game server without nginx or updater is online", async () => {
    const status = await checkGameServerStatus("http://localhost:4269", {
      fetchFn: fetchStub({ [GAME_SERVER_HEALTHCHECK_ROUTE]: ok }),
    });
    expect(status).toBe("online");
  });

  test("game server down during a running deploy is updating", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: upstreamDown,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: updaterHealth("running"),
        [NGINX_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("updating");
  });

  test("queued deploy also counts as updating", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: upstreamDown,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: updaterHealth("idle", true),
        [NGINX_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("updating");
  });

  test("a healthy game server wins over a running deploy", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: ok,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: updaterHealth("running"),
        [NGINX_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("online");
  });

  test("game server down with idle updater is app_down", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: upstreamDown,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: updaterHealth("idle"),
        [NGINX_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("app_down");
  });

  test("only nginx answering is app_down (VM up, app and updater down)", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: upstreamDown,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: upstreamDown,
        [NGINX_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("app_down");
  });

  test("a reachable host that is not a game server is app_down", async () => {
    // e.g. the URL points at some other web server: 200s with non-health HTML.
    const html = (): Response =>
      new Response("<html>hello</html>", { status: 200 });
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: html,
        [DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE]: html,
        [NGINX_HEALTHCHECK_ROUTE]: html,
      }),
    });
    expect(status).toBe("app_down");
  });

  test("nothing answering is unreachable", async () => {
    const status = await checkGameServerStatus(BASE_URL, {
      fetchFn: fetchStub({}),
    });
    expect(status).toBe("unreachable");
  });

  test("an invalid url is unreachable without fetching", async () => {
    const status = await checkGameServerStatus("not a url", {
      fetchFn: fetchStub({
        [GAME_SERVER_HEALTHCHECK_ROUTE]: ok,
      }),
    });
    expect(status).toBe("unreachable");
  });
});
