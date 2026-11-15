// @lorahworld/game-server
//
// The Lorahworld game server as a library: the authoritative game loop, the
// world manager and the socket event handlers, independent of where they
// run. Its host supplies the sockets, the storage and the world runtime —
// see create-game-server.ts. Most modules are imported by path
// (`@lorahworld/game-server/world/WorldManager`); these are the entry points.

export { createGameServer } from "./create-game-server";
export type { ICreateGameServerOpts, IGameServerInstance } from "./create-game-server";
export { createDefaultGameServerConfig } from "./config/default-game-server-config";
export type { IGameServerStorage } from "./storage/IGameServerStorage";
export type {
  IGameServer,
  IGameServerSocket,
} from "./transport/GameServerTransport";
export type { IWorldRuntime } from "./world/world-runtime";
export { setGameServerLogger } from "./utils/logger";
export { createLocalGameServer } from "./local/create-local-game-server";
export { serveLocalGameServer } from "./local/local-game-server-worker";
export { LocalClientSocket } from "./local/LocalClientSocket";
