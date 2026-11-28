// auth-session-routes.ts
//
// The auth session routes (`/auth/session/{token,whoami,logout}`), answered
// by the app itself. On the web the client's Next server holds them: the
// page sends its token, whoami and logout requests there, and the routes
// call the auth server with the refresh token they keep in an HTTP-only
// cookie. A static export has no server, so the desktop app's main process
// runs the very same route handlers (@schemavaults/auth-server-sdk) for the
// pages it serves — the sign-in behaves as it does on the site, and the
// refresh token stays out of the page here too.

import {
  AuthSessionRefreshTokenCookieName,
  createAuthSessionLogoutRoute,
  createAuthSessionTokenRoute,
  createAuthSessionWhoamiRoute,
  type AuthSessionRouteOptions,
  type AuthSessionUpstreamFetch,
} from "@schemavaults/auth-server-sdk/auth-session-route";
import type { StaticExportManifest } from "@lorahworld/common/StaticExport";
import {
  parseSetCookie,
  serializeCookieHeader,
  type SessionCookieChange,
  type SessionCookieStore,
} from "./session-cookie";

type SessionRouteHandler = (request: Request) => Promise<Response>;

interface SessionRoute {
  method: "GET" | "POST";
  handler: SessionRouteHandler;
  /** Whether a successful answer ends the session. */
  endsSession: boolean;
}

export interface AuthSessionRouterOptions {
  /** The export's manifest: the site's origin and its auth settings. */
  manifest: Pick<StaticExportManifest, "site_origin" | "auth">;
  /** Where the refresh token is kept between requests. */
  cookies: SessionCookieStore;
  /** How the routes reach the auth server. */
  upstreamFetch: AuthSessionUpstreamFetch;
  /** Called once the logout route has ended the session. */
  onLoggedOut?: () => void | Promise<void>;
}

/**
 * Answers a request if it is for one of the auth session routes; null when
 * the path is not one of them (it is for a file of the export).
 */
export type AuthSessionRouter = (request: Request) => Promise<Response | null>;

export function createAuthSessionRouter({
  manifest,
  cookies,
  upstreamFetch,
  onLoggedOut,
}: AuthSessionRouterOptions): AuthSessionRouter {
  const { auth, site_origin } = manifest;
  const options: AuthSessionRouteOptions = {
    client_app_id: auth.client_app_id,
    auth_server_url: auth.auth_server_url,
    environment: auth.environment,
    fetch: upstreamFetch,
  };
  const secure: boolean = auth.environment !== "development" && auth.environment !== "test";
  const cookieName: string = AuthSessionRefreshTokenCookieName(auth.client_app_id, secure);
  const routes: ReadonlyMap<string, SessionRoute> = new Map<string, SessionRoute>([
    [
      auth.session_routes.token,
      { method: "POST", handler: createAuthSessionTokenRoute(options).POST, endsSession: false },
    ],
    [
      auth.session_routes.whoami,
      { method: "GET", handler: createAuthSessionWhoamiRoute(options).GET, endsSession: false },
    ],
    [
      auth.session_routes.logout,
      { method: "POST", handler: createAuthSessionLogoutRoute(options).POST, endsSession: true },
    ],
  ]);

  /**
   * The request as a browser would have sent it to the site's own server:
   * same-origin (the routes refuse anything else), with the session cookie.
   * Only the app's pages can reach this router, so the origin is theirs.
   */
  async function toRouteRequest(request: Request, route: SessionRoute): Promise<Request> {
    const headers = new Headers();
    for (const name of ["content-type", "accept"]) {
      const value: string | null = request.headers.get(name);
      if (value !== null) {
        headers.set(name, value);
      }
    }
    if (route.method === "POST") {
      // Browsers name the origin on every POST, and only there on a
      // same-origin request; the routes pass it on to the auth server
      headers.set("origin", site_origin);
    }
    const stored: string | null = await cookies.get(cookieName);
    if (stored !== null) {
      headers.set("cookie", serializeCookieHeader(cookieName, stored));
    }
    return new Request(new URL(new URL(request.url).pathname, site_origin), {
      method: route.method,
      headers,
      body: route.method === "POST" ? await request.text() : undefined,
    });
  }

  /** Moves the session cookie a route set into the store, and out of the answer. */
  async function takeSessionCookie(response: Response): Promise<Response> {
    for (const header of response.headers.getSetCookie()) {
      const change: SessionCookieChange | null = parseSetCookie(header);
      if (change === null || change.name !== cookieName) {
        continue;
      }
      if (change.action === "set") {
        await cookies.set(cookieName, change.value, change.maxAgeSeconds);
      } else {
        await cookies.remove(cookieName);
      }
    }
    const headers = new Headers(response.headers);
    headers.delete("set-cookie");
    return new Response(response.body, { status: response.status, headers });
  }

  return async function routeAuthSessionRequest(request: Request): Promise<Response | null> {
    const route: SessionRoute | undefined = routes.get(new URL(request.url).pathname);
    if (route === undefined) {
      return null;
    }
    if (request.method !== route.method) {
      return new Response(null, { status: 405, headers: { Allow: route.method } });
    }
    const response: Response = await takeSessionCookie(
      await route.handler(await toRouteRequest(request, route)),
    );
    if (route.endsSession && response.ok) {
      await onLoggedOut?.();
    }
    return response;
  };
}
