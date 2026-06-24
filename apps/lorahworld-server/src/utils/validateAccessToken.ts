// validateAccessToken.ts
//
// Shared access-token validation used to authenticate incoming game sockets.
// Verifies a Bearer access token against the SchemaVaults auth server (via the
// RouteGuardFactory) and returns the authenticated user, or null when the token
// is missing/invalid/not allowed.

import type {
  ApiServerId,
  IRouteGuard,
  RouteGuardFactory,
  UserData,
} from "@schemavaults/auth-server-sdk";

/**
 * Validate an `Authorization: Bearer <jwt>` header value against the auth
 * server and return the authenticated user.
 *
 * @param route_guard_factory Factory used to verify the token.
 * @param authorizationHeader Full header value (e.g. `"Bearer eyJ..."`), or null.
 * @param api_server_id The audience the token must be scoped to (this server).
 * @returns The authenticated {@link UserData} on success, otherwise `null`.
 */
export default async function validateAccessToken(
  route_guard_factory: RouteGuardFactory,
  authorizationHeader: string | null,
  api_server_id: ApiServerId,
): Promise<UserData | null> {
  if (
    !authorizationHeader ||
    typeof authorizationHeader !== "string" ||
    !authorizationHeader.startsWith("Bearer ")
  ) {
    return null;
  }

  const guard: IRouteGuard = await route_guard_factory.createGuardFromAuthHeader(
    "authenticated",
    authorizationHeader,
    api_server_id,
  );

  if (!guard.isAccessAllowed() || !guard.user) {
    return null;
  }

  return guard.user;
}
