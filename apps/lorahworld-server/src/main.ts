
import { Server as BunSocketIoEngine } from "@socket.io/bun-engine";
import {
  ServerConfigLoader,
  type LorahworldServerConfig,
} from "@/utils/config";
import GameLoop, { type IGameTickHooks } from "./game-loop";
import LorahworldServer from "@/lorahworld-server";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import debugLogGameState from "@/utils/debug-log-game-state";
import setupListeners from "./setup-socketio-game-loop-event-listeners";
import SocketIoGameTickStateBroadcaster from "./SocketIoGameTickStateBroadcaster";
import SocketUserMap from "./SocketUserMap";
import LOGGER from "@/utils/logger";
import type { Server as BunHttpServer } from "bun";
import { type ApiServerId, RouteGuardFactory, type SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import DBH from "@/db";
import allowWebsocketUpgradeRequest from "./utils/allowWebsocketUpgradeRequest";
import migrateToLatest from "@/db/migrate-to-latest";

export default async function main(): Promise<void> {
  const START_SERVER_SETUP_TIME: number = Date.now();

  LOGGER.verbose("Attempting to load Lorahworld server configuration...");

  const config: LorahworldServerConfig = ServerConfigLoader.load();

  const debug: boolean = config.debug;
  const environment: SchemaVaultsAppEnvironment = config.environment;
  const game_server_port: number = config.game_server_port;
  const api_server_id: ApiServerId = config.api_server_id;

  LOGGER.verbose("Attempting to initialize database handle...");

  await using dbh = new DBH({ environment });

  LOGGER.verbose("Attempting to ensure latest database migrations have been applied...");

  await migrateToLatest(dbh.db);

  LOGGER.verbose(`Attempting to setup Lorahworld server on port '${game_server_port satisfies number}'...`);

  const server = LorahworldServer.setupServer();

  if (debug) {
    LOGGER.verbose("Attempting to connect Lorahworld server to Socket.IO Bun Engine...");
  }

  const route_guard_factory = new RouteGuardFactory({
    environment,
  })

  const engine = new BunSocketIoEngine({
    path: "/lorahworld.socket/",
    cors: {
      origin: "*",
    },
    allowRequest: async (req: Request, server: BunHttpServer<unknown>): Promise<void> => await allowWebsocketUpgradeRequest({
      req,
      server,
      api_server_id,
      logger: LOGGER,
      route_guard_factory
    })
  });

  server.bind(engine);

  LOGGER.verbose("Server engine ready. Setting up game loop...");

  const broadcaster = new SocketIoGameTickStateBroadcaster(server);

  const gameTickHooks: IGameTickHooks = {
    onStartTick: (state: ILorahworldServerGameState): void => {
      const server_time: number = state.server_time;
      if (debug && server_time % config.ticks_per_game_day === 0) {
        if (server_time === 0) {
          LOGGER.verbose("Start of game history! Game Tick = 0");
        }
        const fullDaysPassed: number = server_time / config.ticks_per_game_day;
        if (fullDaysPassed > 0) {
          LOGGER.verbose(`${fullDaysPassed} days have passed!`);
        }
        LOGGER.verbose(`Start of day ${fullDaysPassed}`);
      }

      if (
        debug &&
        server_time % Math.round(config.ticks_per_game_day / 24) === 0 &&
        server_time > 0
      ) {
        LOGGER.verbose(`One game hour has passed! Game Tick = ${server_time}`);
      }
    },
    onFinishTick: (state: ILorahworldServerGameState): void => {
      if (debug && state.server_time % 250 === 0) {
        debugLogGameState(state, "tick_end");
      }
    },
  };

  const socketUserMap = new SocketUserMap();

  // Initialize game loop runnner
  const gameLoop = new GameLoop({
    config,
    hooks: gameTickHooks,
    setupListeners: setupListeners(server, socketUserMap),
    broadcaster,
    logger: LOGGER
  });

  function startGame(): void {
    const state: ILorahworldServerGameState =
      LorahworldServerGameStateBuilder.defaultGameState;

    gameLoop.start(state);
    return;
  }

  const START_GAME_LOOP_TIME: number = Date.now();
  const SETUP_DURATION_MS: number = START_GAME_LOOP_TIME - START_SERVER_SETUP_TIME;
  LOGGER.verbose(`Starting game loop after spending ${SETUP_DURATION_MS}ms on setup...`)

  startGame();

  Bun.serve({
    ...engine.handler(),
    port: game_server_port,
  })
}
