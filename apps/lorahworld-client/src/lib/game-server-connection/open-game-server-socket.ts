// open-game-server-socket.ts
//
// The Socket.IO connection to a game server over the network (an offline
// game hands in its own socket instead — `offline/`). Created unconnected:
// the connection connects it once its listeners are on.

import { io } from "socket.io-client";
import type { Socket } from "../Socket";
import { createHandshakeAuth, type IHandshakeAuthOpts } from "./handshake-auth";

export interface IOpenGameServerSocketOpts extends IHandshakeAuthOpts {
  game_server_url: string;
}

export function openGameServerSocket({
  game_server_url,
  ...handshake
}: IOpenGameServerSocketOpts): Socket {
  return io(game_server_url, {
    path: "/lorahworld.socket/",
    autoConnect: false,
    // Open the WebSocket straight away instead of long-polling first and
    // upgrading (one round of HTTP requests fewer before the handshake);
    // where the WebSocket cannot open (a proxy that refuses the upgrade),
    // fall back to long-polling rather than fail.
    transports: ["websocket", "polling"],
    tryAllTransports: true,
    auth: createHandshakeAuth(handshake),
  });
}

export default openGameServerSocket;
