// setup-connection-handlers.ts
//
// Wires Socket.IO connections to the WorldManager: on every connection, each
// handler in the socket event registry (socket-handlers/registry.ts, one
// module per client event) builds its listener for that socket. Handlers
// validate their payloads, decide anything that needs the database or admin
// rights on the main thread (world workers never touch the database), and
// forward the rest into the socket's world.

import { log, verbose } from "@/utils/logger";
import {
  createDisconnectListener,
  registerSocketEventHandlers,
  SOCKET_EVENT_HANDLERS,
  type ISocketHandlerContext,
  type ISocketHandlerDependencies,
  type TSocketEventHandlerRegistry,
} from "@/socket-handlers";

export type ISetupConnectionHandlersOpts = ISocketHandlerDependencies;

export default function setupConnectionHandlers(
  dependencies: ISetupConnectionHandlersOpts,
  handlers: TSocketEventHandlerRegistry = SOCKET_EVENT_HANDLERS,
): void {
  verbose("Setting up server connection handlers...");

  dependencies.server.on("connection", (socket): void => {
    log(`Game socket connected: '${socket.id}'`);
    const context: ISocketHandlerContext = { ...dependencies, socket };
    registerSocketEventHandlers(context, handlers);
    socket.on("disconnect", createDisconnectListener(context));
    // Everyone's player list gains the newcomer
    dependencies.playerList?.schedule();
    // A party member who was away is back
    if (socket.data.uid) {
      dependencies.parties?.onSocketConnected(socket.data.uid);
    }
  });
}
