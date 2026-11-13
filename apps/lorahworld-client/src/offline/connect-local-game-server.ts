// connect-local-game-server.ts
//
// Starts a local game server for one offline session and returns the
// game's connection to it: a Web Worker running the server
// (`local-game-server.worker.ts`), and a GameServerConnection whose socket
// talks to that worker instead of the network. Everything above the
// connection — the stores, the HUD, the prediction — is the online game's,
// unchanged.

import {
  LocalClientSocket,
  type ILocalGameServerWorker,
} from "@lorahworld/game-server/local/LocalClientSocket";
import GameServerConnection, {
  type GameServerConnectionHandlers,
} from "@/lib/GameServerConnection";
import type { Socket } from "@/lib/Socket";
import { offlineConnectionSettings } from "./offline-game-settings";

export interface LocalGameServerSessionOpts {
  /** The offline player's uid; they are the admin of their own server. */
  uid: string;
  /** Whether the session's character starts in the tutorial world. */
  tutorial: boolean;
  debug?: boolean;
  handlers?: GameServerConnectionHandlers;
}

export interface LocalGameServerSession {
  connection: GameServerConnection;
  /** End the session: the worker, and with it the world, are gone. */
  terminate: () => void;
}

export function connectLocalGameServer({
  uid,
  tutorial,
  debug = false,
  handlers,
}: LocalGameServerSessionOpts): LocalGameServerSession {
  const worker = new Worker(
    new URL("./local-game-server.worker.ts", import.meta.url),
    { type: "module", name: "lorahworld-local-game-server" },
  );
  const socket = new LocalClientSocket({
    worker: worker as unknown as ILocalGameServerWorker,
    server: { tutorial, adminUids: [uid] },
    handshake: { uid },
  });
  const connection = new GameServerConnection(
    offlineConnectionSettings(uid, debug),
    // Unused: the local socket has already introduced the player
    { insecure_dev_uid: uid },
    handlers,
    // The local socket has the part of a Socket.IO socket the game uses
    (): Socket => socket as unknown as Socket,
  );
  return {
    connection,
    terminate: (): void => socket.terminate(),
  };
}

export default connectLocalGameServer;
