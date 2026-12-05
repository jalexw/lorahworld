// GameServerConnectionAuth.ts
//
// Who a connection says it is, and what it reports back to its owner.

/**
 * Resolves a fresh access token (JWT string) scoped to the game server's
 * audience. Invoked by Socket.IO on every (re)connection so an expired token is
 * never reused.
 */
export type AccessTokenProvider = () => Promise<string>;

/**
 * DEV ONLY: self-declared uid sent raw in the handshake instead of an access
 * token. Only useful against a game server running with
 * DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true.
 */
export interface InsecureDevUidHandshake {
  insecure_dev_uid: string;
}

export type GameServerConnectionAuth =
  | AccessTokenProvider
  | InsecureDevUidHandshake;

export interface GameServerConnectionHandlers {
  /**
   * Called when the server refuses the connection — most often a missing or
   * incorrect game server password, a rejected access token, or a client
   * version the server does not accept (the error's `data` is then a
   * `ClientVersionRefusal`, see components/game-server-connect-error/). Socket.IO does
   * not retry after a handshake middleware rejection, so the connection is
   * dead once this fires.
   */
  onConnectError?: (error: Error) => void;
}
