import { beforeEach, describe, expect, test } from "bun:test";
import { createAuthSessionRouter, type AuthSessionRouter } from "./auth-session-routes";
import type { SessionCookieStore } from "./session-cookie";

const SITE_ORIGIN = "https://lorahworld.example";
const AUTH_SERVER = "https://auth.example";
const COOKIE_NAME = "__Host-schemavaults_refresh_token_lorahworld-client";
const MANIFEST = {
  site_origin: SITE_ORIGIN,
  auth: {
    client_app_id: "lorahworld-client",
    environment: "production" as const,
    auth_server_url: AUTH_SERVER,
    session_routes: {
      token: "/auth/session/token",
      whoami: "/auth/session/whoami",
      logout: "/auth/session/logout",
    },
  },
};

interface UpstreamCall {
  url: string;
  method: string;
  headers: Headers;
  body: string;
}

/** A cookie store in memory, remembering what it was asked to keep. */
class MemoryCookieStore implements SessionCookieStore {
  public readonly cookies = new Map<string, { value: string; maxAgeSeconds: number | null }>();
  public async get(name: string): Promise<string | null> {
    return this.cookies.get(name)?.value ?? null;
  }
  public async set(name: string, value: string, maxAgeSeconds: number | null): Promise<void> {
    this.cookies.set(name, { value, maxAgeSeconds });
  }
  public async remove(name: string): Promise<void> {
    this.cookies.delete(name);
  }
}

let cookies: MemoryCookieStore;
let upstreamCalls: UpstreamCall[];
let upstreamAnswer: (call: UpstreamCall) => Response;
let loggedOut: number;
let route: AuthSessionRouter;

beforeEach(() => {
  cookies = new MemoryCookieStore();
  upstreamCalls = [];
  loggedOut = 0;
  upstreamAnswer = (): Response => Response.json({});
  route = createAuthSessionRouter({
    manifest: MANIFEST,
    cookies,
    upstreamFetch: async (url, init): Promise<Response> => {
      const call: UpstreamCall = {
        url,
        method: init.method ?? "GET",
        headers: new Headers(init.headers),
        body: typeof init.body === "string" ? init.body : "",
      };
      upstreamCalls.push(call);
      return upstreamAnswer(call);
    },
    onLoggedOut: (): void => {
      loggedOut += 1;
    },
  });
});

/** The request as the app's protocol handler sees it: no Origin, no cookies. */
function pageRequest(path: string, method: string, form?: Record<string, string>): Request {
  return new Request(`${SITE_ORIGIN}${path}`, {
    method,
    headers: form ? { "content-type": "application/x-www-form-urlencoded" } : undefined,
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
}

describe("createAuthSessionRouter", () => {
  test("leaves every other path to the export's files", async () => {
    expect(await route(pageRequest("/", "GET"))).toBeNull();
    expect(await route(pageRequest("/auth/login", "GET"))).toBeNull();
    expect(await route(pageRequest("/auth/session/other", "POST"))).toBeNull();
    expect(upstreamCalls).toHaveLength(0);
  });

  test("redeeming a code keeps the refresh token out of the page", async () => {
    upstreamAnswer = (): Response =>
      Response.json({
        access_token: "access-1",
        refresh_token: "refresh-1",
        refresh_token_expires_in: 3600,
      });
    const response = await route(
      pageRequest("/auth/session/token", "POST", {
        grant_type: "authorization_code",
        client_id: "lorahworld-client",
        code: "code-1",
        code_verifier: "verifier-1",
      }),
    );
    expect(response?.status).toBe(200);
    expect(response?.headers.get("set-cookie")).toBeNull();
    const body = (await response?.json()) as Record<string, unknown>;
    expect(body.access_token).toBe("access-1");
    expect(body.refresh_token).toBeUndefined();
    expect(cookies.cookies.get(COOKIE_NAME)).toEqual({ value: "refresh-1", maxAgeSeconds: 3600 });

    // The auth server was asked as the site's own server would ask it
    expect(upstreamCalls).toHaveLength(1);
    const call = upstreamCalls[0]!;
    expect(call.url).toBe(`${AUTH_SERVER}/api/oidc/token`);
    expect(call.method).toBe("POST");
    expect(call.headers.get("origin")).toBe(SITE_ORIGIN);
    expect(new URLSearchParams(call.body).get("code")).toBe("code-1");
  });

  test("a refresh presents the stored token, which the page never held", async () => {
    await cookies.set(COOKIE_NAME, "refresh-1", 3600);
    upstreamAnswer = (): Response =>
      Response.json({
        access_token: "access-2",
        refresh_token: "refresh-2",
        refresh_token_expires_in: 7200,
      });
    const response = await route(
      pageRequest("/auth/session/token", "POST", {
        grant_type: "refresh_token",
        client_id: "lorahworld-client",
        refresh_token: "whatever-the-page-says",
      }),
    );
    expect(response?.status).toBe(200);
    expect(new URLSearchParams(upstreamCalls[0]!.body).get("refresh_token")).toBe("refresh-1");
    expect(cookies.cookies.get(COOKIE_NAME)).toEqual({ value: "refresh-2", maxAgeSeconds: 7200 });
  });

  test("a refresh with no session never reaches the auth server", async () => {
    const response = await route(
      pageRequest("/auth/session/token", "POST", {
        grant_type: "refresh_token",
        client_id: "lorahworld-client",
      }),
    );
    expect(response?.status).toBe(400);
    expect(((await response?.json()) as { error: string }).error).toBe("invalid_grant");
    expect(upstreamCalls).toHaveLength(0);
  });

  test("a refused refresh ends the stored session", async () => {
    await cookies.set(COOKIE_NAME, "revoked", 3600);
    upstreamAnswer = (): Response => Response.json({ error: "invalid_grant" }, { status: 400 });
    const response = await route(
      pageRequest("/auth/session/token", "POST", {
        grant_type: "refresh_token",
        client_id: "lorahworld-client",
      }),
    );
    expect(response?.status).toBe(400);
    expect(cookies.cookies.has(COOKIE_NAME)).toBe(false);
  });

  test("whoami loads the user with the stored token, and no Origin (a same-origin GET)", async () => {
    expect((await route(pageRequest("/auth/session/whoami", "GET")))?.status).toBe(401);
    expect(upstreamCalls).toHaveLength(0);

    await cookies.set(COOKIE_NAME, "refresh-1", 3600);
    upstreamAnswer = (): Response => Response.json({ uid: "player-1" });
    const response = await route(pageRequest("/auth/session/whoami", "GET"));
    expect(await response?.json()).toEqual({ uid: "player-1" });
    const call = upstreamCalls[0]!;
    expect(call.url).toBe(`${AUTH_SERVER}/api/auth/whoami/lorahworld-client`);
    expect(call.headers.get("authorization")).toBe("Bearer refresh-1");
    expect(call.headers.get("origin")).toBeNull();
  });

  test("whoami with a token the auth server no longer knows ends the session", async () => {
    await cookies.set(COOKIE_NAME, "expired", 3600);
    upstreamAnswer = (): Response => Response.json({ error: "unauthorized" }, { status: 401 });
    expect((await route(pageRequest("/auth/session/whoami", "GET")))?.status).toBe(401);
    expect(cookies.cookies.has(COOKIE_NAME)).toBe(false);
  });

  test("logout revokes the session, forgets the token and tells the app", async () => {
    await cookies.set(COOKIE_NAME, "refresh-1", 3600);
    const response = await route(pageRequest("/auth/session/logout", "POST"));
    expect(response?.status).toBe(200);
    expect(response?.headers.get("set-cookie")).toBeNull();
    expect(upstreamCalls[0]!.url).toBe(`${AUTH_SERVER}/api/auth/logout/lorahworld-client`);
    expect(upstreamCalls[0]!.headers.get("authorization")).toBe("Bearer refresh-1");
    expect(cookies.cookies.has(COOKIE_NAME)).toBe(false);
    expect(loggedOut).toBe(1);
  });

  test("a route answers its own method only", async () => {
    const response = await route(pageRequest("/auth/session/token", "GET"));
    expect(response?.status).toBe(405);
    expect(response?.headers.get("allow")).toBe("POST");
    expect((await route(pageRequest("/auth/session/whoami", "POST")))?.status).toBe(405);
    expect(upstreamCalls).toHaveLength(0);
  });

  test("an unreachable auth server is a gateway error, and the session survives it", async () => {
    await cookies.set(COOKIE_NAME, "refresh-1", 3600);
    upstreamAnswer = (): Response => {
      throw new Error("net::ERR_INTERNET_DISCONNECTED");
    };
    const response = await route(
      pageRequest("/auth/session/token", "POST", {
        grant_type: "refresh_token",
        client_id: "lorahworld-client",
      }),
    );
    expect(response?.status).toBe(502);
    expect(cookies.cookies.get(COOKIE_NAME)?.value).toBe("refresh-1");
  });
});
