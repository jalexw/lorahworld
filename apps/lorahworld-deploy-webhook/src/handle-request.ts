import { isAuthorized } from "./auth";
import type { DeployManager } from "./deploy-manager";

/** Path nginx forwards to the sidecar (`location = /lorahworld.update`). */
export const UPDATE_PATH = "/lorahworld.update";
export const HEALTH_PATH = "/healthz";
/**
 * Public healthcheck, proxied by nginx (`location = /lorahworld.updater-healthz`)
 * so the game client can tell "the app is mid-deploy" apart from "the app is
 * down". Must match DEPLOY_WEBHOOK_HEALTHCHECK_ROUTE in
 * packages/lorahworld-common/src/GameServerHttpRoutes.ts (not imported — this
 * sidecar is zero-dependency by design).
 */
export const PUBLIC_HEALTH_PATH = "/lorahworld.updater-healthz";

export interface RequestHandlerOptions {
  readonly secret: string;
  readonly manager: DeployManager;
  readonly log?: (message: string) => void;
}

function json(status: number, body: unknown, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

// The public healthcheck is fetched cross-origin by the game client's
// browser, so it must answer with CORS headers (and to preflights).
const healthCorsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

/**
 * Routes:
 *   POST /lorahworld.update            (Bearer secret) → 202 started|queued
 *   GET  /lorahworld.update            (Bearer secret) → 200 deploy status
 *   GET  /healthz                      → 200, no auth (loopback only)
 *   GET  /lorahworld.updater-healthz   → 200, no auth, CORS (exposed via nginx);
 *        reports deploy state (idle|running + queued) without log tails so the
 *        game client can tell an in-progress update apart from an outage
 */
export function createRequestHandler(options: RequestHandlerOptions): (request: Request) => Response {
  const log = options.log ?? (() => {});

  return (request: Request): Response => {
    const { pathname } = new URL(request.url);

    if (pathname === HEALTH_PATH || pathname === PUBLIC_HEALTH_PATH) {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: healthCorsHeaders });
      }
      if (request.method !== "GET") {
        return json(405, { error: "method_not_allowed" }, { allow: "GET, OPTIONS", ...healthCorsHeaders });
      }
      const { state, queued } = options.manager.getStatus();
      return json(200, { status: "ok", deploy: { state, queued } }, healthCorsHeaders);
    }

    if (pathname !== UPDATE_PATH) {
      return json(404, { error: "not_found" });
    }

    if (!isAuthorized(request, options.secret)) {
      log(`unauthorized ${request.method} ${pathname}`);
      return json(401, { error: "unauthorized" });
    }

    if (request.method === "POST") {
      const outcome = options.manager.requestDeploy();
      log(`deploy requested → ${outcome}`);
      return json(202, { status: outcome });
    }

    if (request.method === "GET") {
      return json(200, options.manager.getStatus());
    }

    return json(405, { error: "method_not_allowed" }, { allow: "GET, POST" });
  };
}
