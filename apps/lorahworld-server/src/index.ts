import { Server as Engine } from "@socket.io/bun-engine";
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

const config: LorahworldServerConfig = ServerConfigLoader.load();

const { debug, game_server_port, ticks_per_game_day } = config;

LOGGER.verbose("Setting up Lorahworld server...");

const server = LorahworldServer.setupServer();

if (debug) {
  LOGGER.verbose("Connecting Lorahworld server to Socket.IO Bun Engine...");
}

const engine = new Engine({
  path: "/lorahworld.socket/",
  cors: {
    origin: "*",
  },
});

server.bind(engine);

LOGGER.verbose("Engine ready. Setting up game loop...");

const broadcaster = new SocketIoGameTickStateBroadcaster(server);

const gameTickHooks: IGameTickHooks = {
  onStartTick: (state: ILorahworldServerGameState): void => {
    const server_time: number = state.server_time;
    if (debug && server_time % ticks_per_game_day === 0) {
      if (server_time === 0) {
        LOGGER.verbose("Start of game history! Game Tick = 0");
      }
      const fullDaysPassed: number = server_time / ticks_per_game_day;
      if (fullDaysPassed > 0) {
        LOGGER.verbose(`${fullDaysPassed} days have passed!`);
      }
      LOGGER.verbose(`Start of day ${fullDaysPassed}`);
    }

    if (
      debug &&
      server_time % Math.round(ticks_per_game_day / 24) === 0 &&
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

startGame();

export default {
  port: game_server_port,
  ...engine.handler(),
  idleTimeout: 30, // must be greater than the "pingInterval" option of the engine, which defaults to 25 seconds
};
