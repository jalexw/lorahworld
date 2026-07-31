import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Constant-time secret comparison. Both sides are hashed first so the
 * comparison never leaks length information either.
 */
export function secretsMatch(presented: string, expected: string): boolean {
  const a = createHash("sha256").update(presented).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

const BEARER_PREFIX = "bearer ";

/** True when the request carries `Authorization: Bearer <secret>` with the expected secret. */
export function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization");
  if (typeof header !== 'string') return false;
  if (!header || header.length <= BEARER_PREFIX.length) return false;
  if (!header.slice(0, BEARER_PREFIX.length).toLowerCase().startsWith(BEARER_PREFIX)) return false;
  return secretsMatch(header.slice(BEARER_PREFIX.length).trim(), secret);
}
