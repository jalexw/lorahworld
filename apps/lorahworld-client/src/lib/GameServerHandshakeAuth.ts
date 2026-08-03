// GameServerHandshakeAuth.ts
//
// Shape of the Socket.IO handshake `auth` payload the client sends to the game
// server, and the helper that folds the optional game server password into it.
//
// The password is a server-wide gate (GAME_SERVER_PASSWORD on the server side)
// that sits in front of authentication, so it rides alongside the identity
// (access token or, in insecure dev mode, the self-declared uid) rather than
// replacing it.

/** Normal auth: a SchemaVaults access token scoped to the server's audience. */
export interface AccessTokenHandshakeIdentity {
  token: string;
}

/** DEV ONLY: a self-declared uid, trusted only by an insecure-dev-mode server. */
export interface InsecureDevUidHandshakeIdentity {
  uid: string;
}

export type GameServerHandshakeIdentity =
  | AccessTokenHandshakeIdentity
  | InsecureDevUidHandshakeIdentity;

export type GameServerHandshakeAuthPayload = GameServerHandshakeIdentity & {
  password?: string;
};

/**
 * Attach the game server password to a handshake identity, when one is
 * configured.
 *
 * The password field is left off entirely for a blank/whitespace-only setting
 * (the connect form's password input is optional and defaults to ""), so a
 * server that requires no password sees exactly the handshake it saw before
 * this field existed. Surrounding whitespace is trimmed to match how the
 * server parses GAME_SERVER_PASSWORD, so a pasted value with a stray space
 * still connects.
 */
export function withGameServerPassword(
  identity: GameServerHandshakeIdentity,
  game_server_password: string | undefined,
): GameServerHandshakeAuthPayload {
  if (typeof game_server_password !== "string") {
    return identity;
  }
  const password: string = game_server_password.trim();
  if (password.length === 0) {
    return identity;
  }
  return { ...identity, password };
}

export default withGameServerPassword;
