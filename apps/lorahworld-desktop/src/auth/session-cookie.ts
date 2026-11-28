// session-cookie.ts
//
// The auth session routes keep the player's refresh token in a cookie: they
// read it from the request's `Cookie` header and write it with `Set-Cookie`
// (see @schemavaults/auth-server-sdk/auth-session-route). A browser does
// both for a web server; here the app's main process answers the routes, so
// it carries the cookie between them and its own store itself — the token
// never reaches the page.

/** What a `Set-Cookie` header asks of the store, for one cookie. */
export type SessionCookieChange =
  | { action: "set"; name: string; value: string; maxAgeSeconds: number | null }
  | { action: "remove"; name: string };

/**
 * Reads a `Set-Cookie` header. A cookie set with an empty value or
 * `Max-Age=0` is one being cleared. Null when the header is not a cookie.
 */
export function parseSetCookie(header: string): SessionCookieChange | null {
  const [pair, ...attributes] = header.split(";");
  const separator: number = pair?.indexOf("=") ?? -1;
  if (pair === undefined || separator <= 0) {
    return null;
  }
  const name: string = pair.slice(0, separator).trim();
  const value: string = pair.slice(separator + 1).trim();
  if (name.length === 0) {
    return null;
  }
  let maxAgeSeconds: number | null = null;
  for (const attribute of attributes) {
    const [key, raw] = attribute.split("=", 2);
    if (key?.trim().toLowerCase() === "max-age") {
      const seconds: number = Number.parseInt(raw?.trim() ?? "", 10);
      if (Number.isFinite(seconds)) {
        maxAgeSeconds = seconds;
      }
    }
  }
  if (value.length === 0 || (maxAgeSeconds !== null && maxAgeSeconds <= 0)) {
    return { action: "remove", name };
  }
  return { action: "set", name, value, maxAgeSeconds };
}

/** The `Cookie` request header presenting one cookie. */
export function serializeCookieHeader(name: string, value: string): string {
  return `${name}=${value}`;
}

/** Where the session cookie is kept between requests. */
export interface SessionCookieStore {
  /** The cookie's value, or null when there is none (or it has expired). */
  get(name: string): Promise<string | null>;
  /** Keeps the cookie for `maxAgeSeconds` (null: until the app closes). */
  set(name: string, value: string, maxAgeSeconds: number | null): Promise<void>;
  remove(name: string): Promise<void>;
}
