import { isAuthorized } from "./auth";
import type { DeployManager } from "./deploy-manager";

/** Path nginx forwards to the sidecar (`location = /lorahworld.deploy`). */
export const DEPLOY_PATH = "/lorahworld.deploy";
export const HEALTH_PATH = "/healthz";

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

/**
 * Routes:
 *   POST /lorahworld.deploy   (Bearer secret) → 202 started|queued
 *   GET  /lorahworld.deploy   (Bearer secret) → 200 deploy status
 *   GET  /healthz                             → 200, no auth (loopback only)
 */
export function createRequestHandler(options: RequestHandlerOptions): (request: Request) => Response {
  const log = options.log ?? (() => {});

  return (request: Request): Response => {
    const { pathname } = new URL(request.url);

    if (pathname === HEALTH_PATH) {
      if (request.method !== "GET") return json(405, { error: "method_not_allowed" }, { allow: "GET" });
      return json(200, { status: "ok" });
    }

    if (pathname !== DEPLOY_PATH) {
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
