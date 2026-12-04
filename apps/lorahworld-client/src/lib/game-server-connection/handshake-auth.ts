// handshake-auth.ts
//
// The Socket.IO `auth` callback, re-evaluated on every (re)connection:
// acquire a fresh access token and hand it to the server, which validates
// it during the handshake (or, in insecure dev mode, hand over the
// self-declared uid). The optional game server password and the client's
// version ride along with either identity — servers configured with
// GAME_SERVER_PASSWORD refuse the handshake without the one, and a server
// may refuse versions it does not accept (ACCEPTED_CLIENT_VERSIONS) by the
// other.

import {
  withClientVersion,
  withGameServerPassword,
  type GameServerHandshakeAuthPayload,
  type GameServerHandshakeIdentity,
} from "../GameServerHandshakeAuth";
import { CLIENT_VERSION } from "../client-version";
import type { GameServerConnectionAuth } from "./GameServerConnectionAuth";

export type THandshakeAuthCallback = (
  cb: (data: GameServerHandshakeAuthPayload) => void,
) => void;

export interface IHandshakeAuthOpts {
  auth: GameServerConnectionAuth;
  game_server_password: string | undefined;
  debug: boolean;
  /** This client's version (lib/client-version.ts); null leaves it off. */
  client_version?: string | null;
}

/** The handshake `auth` callback for a connection with these settings. */
export function createHandshakeAuth({
  auth,
  game_server_password,
  debug,
  client_version = CLIENT_VERSION,
}: IHandshakeAuthOpts): THandshakeAuthCallback {
  return (cb: (data: GameServerHandshakeAuthPayload) => void): void => {
    const send = (identity: GameServerHandshakeIdentity): void =>
      cb(withClientVersion(withGameServerPassword(identity, game_server_password), client_version));
    if (typeof auth !== "function") {
      console.warn(
        "[GameServerConnection] INSECURE DEV UID AUTH: sending self-declared uid in handshake.",
      );
      send({ uid: auth.insecure_dev_uid });
      return;
    }
    if (debug) {
      console.log("[GameServerConnection] Acquiring access token for handshake...");
    }
    auth()
      .then((token: string): void => send({ token }))
      .catch((e: unknown): void => {
        console.error(
          "[GameServerConnection] Failed to acquire access token for connection:",
          e,
        );
        // Still complete the handshake so the server can reject it cleanly.
        send({ token: "" });
      });
  };
}

export default createHandshakeAuth;
