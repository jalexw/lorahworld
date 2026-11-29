// app-request-handler.ts
//
// Answers the requests of the app's pages. The pages live under the site's
// own origin (the export's `site_origin`) without that site being asked for
// anything: every request of that scheme passes through here, and those for
// the app's origin are answered from the export on disk — or, for the auth
// session routes, by the app itself. Requests for any other origin (the game
// server's HTTP routes) go on to the network.

import type { AuthSessionRouter } from "../auth/auth-session-routes";
import type { StaticExportServer } from "../static-export/serve-static-export";

export interface AppRequestHandlerOptions {
  /** The origin the app's pages are served under. */
  appOrigin: string;
  serveStatic: StaticExportServer;
  routeAuthSession: AuthSessionRouter;
  /** Sends a request for another origin to the network. */
  forward: (request: Request) => Promise<Response>;
  /** Told about a request that could not be answered. */
  onError?: (error: unknown, request: Request) => void;
}

export type AppRequestHandler = (request: Request) => Promise<Response>;

export function createAppRequestHandler({
  appOrigin,
  serveStatic,
  routeAuthSession,
  forward,
  onError,
}: AppRequestHandlerOptions): AppRequestHandler {
  return async function handleAppRequest(request: Request): Promise<Response> {
    let url: URL;
    try {
      url = new URL(request.url);
    } catch (e: unknown) {
      onError?.(e, request);
      return Response.error();
    }
    if (url.origin !== appOrigin) {
      try {
        return await forward(request);
      } catch (e: unknown) {
        // The network failed (offline, an unknown host, a refused CORS
        // request): the page sees a failed request, as it would in a
        // browser — not an answer the server never gave
        onError?.(e, request);
        return Response.error();
      }
    }
    try {
      const sessionResponse: Response | null = await routeAuthSession(request);
      if (sessionResponse !== null) {
        return sessionResponse;
      }
      return await serveStatic(url.pathname, request.method);
    } catch (e: unknown) {
      // The app itself failed to answer one of its own paths
      onError?.(e, request);
      return new Response(null, { status: 500 });
    }
  };
}

/**
 * A request for another origin, named as coming from the app's origin — as
 * the page's own cross-origin request would be, had the browser sent it. The
 * network layer then applies CORS to it as it does for a page, and the server
 * sees who is asking.
 */
export function withAppOrigin(request: Request, appOrigin: string): Request {
  const headers = new Headers(request.headers);
  headers.set("origin", appOrigin);
  return new Request(request, { headers });
}
