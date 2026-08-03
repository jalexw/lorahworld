// setup-game-server-password-middleware.ts
//
// Optional shared-password gate for the whole game server. When
// GAME_SERVER_PASSWORD is set, every socket must present that password in its
// handshake before it is allowed to connect — this is an extra gate in front of
// authentication, not a replacement for it, so it applies in both the real
// access-token mode and the insecure dev uid mode.
//
// Register this middleware BEFORE the auth middleware (see main.ts): a socket
// that cannot say the password should never reach token validation.
//
// The presented password rides the handshake `auth` payload (browsers cannot
// set custom headers on a raw WebSocket); non-browser clients that can set
// headers may use the header below instead. Comparison is constant-time so a
// caller cannot learn the password one character at a time.

import { error, verbose } from "@/utils/logger";
import timingSafeCompare from "@/utils/timingSafeCompare";
import type LorahworldServer from "@/lorahworld-server";

/** Header non-browser clients may present the game server password in. */
export const GAME_SERVER_PASSWORD_HEADER =
  "x-lorahworld-game-server-password" as const satisfies string;

export interface ISetupGameServerPasswordMiddlewareOpts {
  server: LorahworldServer;
  /** The configured password, or `null` when the server requires none. */
  game_server_password: string | null;
}

/**
 * Read the presented password from the handshake `auth.password`, falling back
 * to the {@link GAME_SERVER_PASSWORD_HEADER} header. Returns `null` when the
 * handshake carries no usable (string) password at all.
 */
export function extractPresentedPassword(
  handshakeAuth: unknown,
  passwordHeader: string | string[] | undefined,
): string | null {
  if (
    handshakeAuth &&
    typeof handshakeAuth === "object" &&
    "password" in handshakeAuth &&
    typeof (handshakeAuth as { password: unknown }).password === "string"
  ) {
    return (handshakeAuth as { password: string }).password;
  }
  if (typeof passwordHeader === "string") {
    return passwordHeader;
  }
  // Node lowercases and (for most headers) joins repeats, but a duplicated
  // header can still surface as an array — take the first value.
  if (Array.isArray(passwordHeader) && typeof passwordHeader[0] === "string") {
    return passwordHeader[0];
  }
  return null;
}

/**
 * Install the password gate. Returns whether a middleware was actually
 * registered — no password configured means no gate (and no comparison).
 */
export default function setupGameServerPasswordMiddleware({
  server,
  game_server_password,
}: ISetupGameServerPasswordMiddlewareOpts): boolean {
  if (
    typeof game_server_password !== "string" ||
    game_server_password.length === 0
  ) {
    verbose(
      "No GAME_SERVER_PASSWORD configured; the game server is open to any authenticated player.",
    );
    return false;
  }

  verbose(
    "Setting up Socket.IO game server password middleware; sockets must present GAME_SERVER_PASSWORD to connect.",
  );

  server.use((socket, next) => {
    const presented: string | null = extractPresentedPassword(
      socket.handshake.auth,
      socket.handshake.headers[GAME_SERVER_PASSWORD_HEADER],
    );

    if (presented === null) {
      error(
        `Rejecting socket '${socket.id}': this game server requires a password and none was provided.`,
      );
      next(new Error("unauthorized: game server password required"));
      return;
    }

    if (!timingSafeCompare(presented, game_server_password)) {
      error(
        `Rejecting socket '${socket.id}': incorrect game server password.`,
      );
      next(new Error("unauthorized: incorrect game server password"));
      return;
    }

    verbose(`Socket '${socket.id}' presented the correct game server password.`);
    next();
  });

  return true;
}
