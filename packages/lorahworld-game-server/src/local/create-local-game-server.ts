// create-local-game-server.ts
//
// A whole game server for one player, with no network, database or threads
// behind it: the in-memory socket server, the in-memory storage and worlds
// run in-process, assembled by the same `createGameServer` as the dedicated
// server. It is what the client boots inside a Web Worker to play offline
// (see local-game-server-worker.ts), and nothing it holds outlives it —
// every session starts from a fresh world.

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import createDefaultGameServerConfig from "@/config/default-game-server-config";
import createGameServer, { type IGameServerInstance } from "@/create-game-server";
import InMemoryGameServerStorage from "@/storage/InMemoryGameServerStorage";
import LOGGER from "@/utils/logger";
import { parsePerfReportingConfig } from "@/utils/perf-config";
import createInProcessWorldRuntime from "./in-process-world-runtime";
import LocalSocketServer from "./LocalSocketServer";

export const LOCAL_GAME_SERVER_NAME = "lorahworld-local" as const satisfies string;

export interface ICreateLocalGameServerOpts {
  /**
   * Whether new characters start in the tutorial world. Nothing is kept
   * between sessions, so every session's character is new.
   */
  tutorial: boolean;
  /** uids that are admins of the server (the player's own, to run its commands). */
  adminUids?: readonly string[];
  /** Laid over the default config (the tick rate, the default world's settings, …). */
  config?: Partial<LorahworldServerConfig>;
}

export interface ILocalGameServer {
  /** Where the player's connection is opened (`sockets.connect`). */
  sockets: LocalSocketServer;
  storage: InMemoryGameServerStorage;
  instance: IGameServerInstance;
  config: LorahworldServerConfig;
  /**
   * Stop every world and the server's timers. A page just ends the worker
   * the server runs in; this is for hosts that share their thread with it
   * (tests).
   */
  close(): Promise<void>;
}

export async function createLocalGameServer(
  opts: ICreateLocalGameServerOpts,
): Promise<ILocalGameServer> {
  const config: LorahworldServerConfig = createDefaultGameServerConfig({
    server_name: LOCAL_GAME_SERVER_NAME,
    api_server_id: LOCAL_GAME_SERVER_NAME,
    max_players: 1,
    ...opts.config,
  });
  const sockets = new LocalSocketServer();
  const storage = new InMemoryGameServerStorage();
  const instance: IGameServerInstance = await createGameServer({
    server: sockets,
    config,
    storage,
    runtime: createInProcessWorldRuntime({ storage, config, logger: LOGGER }),
    logger: LOGGER,
    tutorial: opts.tutorial,
    adminUids: opts.adminUids,
    perf: parsePerfReportingConfig({}),
    // Nothing outlives the page, so there is nothing for a crash to lose:
    // players' state is still saved as they leave a world, for their next join
    autosaveIntervalMs: 0,
  });
  return {
    sockets,
    storage,
    instance,
    config,
    close: async (): Promise<void> => {
      await instance.shutdown({ announcement: null });
    },
  };
}

export default createLocalGameServer;
