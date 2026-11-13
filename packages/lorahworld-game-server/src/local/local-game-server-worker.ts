// local-game-server-worker.ts
//
// The local game server as the body of a Web Worker: the page posts a
// `boot` message with the session's options, the worker builds the server
// (create-local-game-server.ts) and from then on relays the page's socket
// packets to it and its packets back. Running in a worker keeps the game
// loop's ticks and the terrain generation off the page's render thread —
// and running, at full rate, in a tab the browser would throttle.
//
// The client's worker module is one call to `serveLocalGameServer(self)`;
// the page's side of the conversation is LocalClientSocket.ts.

import describeError from "@/utils/describeError";
import { error, log } from "@/utils/logger";
import createLocalGameServer, {
  type ICreateLocalGameServerOpts,
  type ILocalGameServer,
} from "./create-local-game-server";
import type { ILocalServerConnection } from "./LocalSocketServer";
import type { TLocalClientPacket, TLocalServerPacket } from "./local-socket-protocol";

/** What the page posts to the worker. */
export type TLocalGameServerWorkerRequest =
  | { type: "boot"; options: ICreateLocalGameServerOpts }
  | { type: "packet"; packet: TLocalClientPacket };

/** What the worker posts to the page. */
export type TLocalGameServerWorkerResponse =
  | { type: "ready" }
  | { type: "failed"; message: string }
  | { type: "packet"; packet: TLocalServerPacket };

/** The worker's global scope, as far as serving needs it. */
export interface ILocalGameServerWorkerScope {
  postMessage(message: TLocalGameServerWorkerResponse): void;
  addEventListener(
    type: "message",
    listener: (event: { data: unknown }) => void,
  ): void;
}

export function serveLocalGameServer(scope: ILocalGameServerWorkerScope): void {
  let booting: boolean = false;
  let server: ILocalGameServer | null = null;
  let connection: ILocalServerConnection | null = null;
  // Packets that arrive while the server is still being built
  const queued: TLocalClientPacket[] = [];

  const receive = (packet: TLocalClientPacket): void => {
    if (!server) {
      queued.push(packet);
      return;
    }
    if (packet.type === "connect") {
      // One page, one connection: a reconnect replaces the last one
      connection?.receive({ type: "disconnect" });
      connection = server.sockets.connect(packet.handshake, (reply): void => {
        scope.postMessage({ type: "packet", packet: reply });
      });
      return;
    }
    connection?.receive(packet);
    if (packet.type === "disconnect") {
      connection = null;
    }
  };

  const boot = (options: ICreateLocalGameServerOpts): void => {
    if (booting) {
      return;
    }
    booting = true;
    createLocalGameServer(options)
      .then((created: ILocalGameServer): void => {
        server = created;
        log("Local game server ready.");
        scope.postMessage({ type: "ready" });
        for (const packet of queued.splice(0)) {
          receive(packet);
        }
      })
      .catch((e: unknown): void => {
        const message: string = describeError(e);
        error(`Local game server failed to start: ${message}`);
        scope.postMessage({ type: "failed", message });
      });
  };

  scope.addEventListener("message", (event: { data: unknown }): void => {
    const request = event.data as TLocalGameServerWorkerRequest;
    switch (request.type) {
      case "boot":
        boot(request.options);
        return;
      case "packet":
        receive(request.packet);
        return;
    }
  });
}

export default serveLocalGameServer;
