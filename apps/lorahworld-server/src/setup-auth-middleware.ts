// setup-auth-middleware.ts
//
// Socket.IO connection middleware that authenticates every incoming game
// socket. The access token arrives in the handshake `auth` payload (browsers
// cannot set custom headers on a raw WebSocket, so the engine-level
// `allowRequest` can't see it). On success the authenticated uid is bound to
// `socket.data.uid` so downstream handlers can trust it; on failure the
// connection is refused before the `connection` event fires.

import { error, verbose } from "@/utils/logger";
import validateAccessToken from "@/utils/validateAccessToken";
import type LorahworldServer from "@/lorahworld-server";
import type { ApiServerId, RouteGuardFactory } from "@schemavaults/auth-server-sdk";

export interface ISetupAuthMiddlewareOpts {
  server: LorahworldServer;
  route_guard_factory: RouteGuardFactory;
  api_server_id: ApiServerId;
}

/** Read the raw JWT from the handshake, preferring `auth.token`. */
function extractToken(handshakeAuth: unknown, authHeader: string | undefined): string | null {
  if (
    handshakeAuth &&
    typeof handshakeAuth === "object" &&
    "token" in handshakeAuth &&
    typeof (handshakeAuth as { token: unknown }).token === "string"
  ) {
    return (handshakeAuth as { token: string }).token;
  }
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length);
  }
  return null;
}

export default function setupAuthMiddleware({
  server,
  route_guard_factory,
  api_server_id,
}: ISetupAuthMiddlewareOpts): void {
  verbose("Setting up Socket.IO authentication middleware...");

  server.use((socket, next) => {
    const token: string | null = extractToken(
      socket.handshake.auth,
      socket.handshake.headers["authorization"],
    );

    if (!token) {
      error(`Rejecting unauthenticated socket '${socket.id}': no access token provided.`);
      next(new Error("unauthorized: missing access token"));
      return;
    }

    validateAccessToken(route_guard_factory, `Bearer ${token}`, api_server_id)
      .then((user) => {
        if (!user) {
          error(`Rejecting socket '${socket.id}': access token is invalid or not allowed.`);
          next(new Error("unauthorized: invalid access token"));
          return;
        }
        socket.data.uid = user.uid;
        verbose(`Authenticated socket '${socket.id}' as user '${user.uid}'.`);
        next();
      })
      .catch((e: unknown) => {
        error(
          `Error validating access token for socket '${socket.id}': ${e instanceof Error ? e.message : String(e)}`,
        );
        next(new Error("unauthorized: token validation failed"));
      });
  });
}
