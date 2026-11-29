/**
 * Where the client is served in production, unless `SITE_URL` says otherwise.
 * In its own module (no `server-only`) so build scripts can read it too.
 */
export const DEFAULT_SITE_URL = "https://lorahworld.jalexw.ca" as const satisfies string;
