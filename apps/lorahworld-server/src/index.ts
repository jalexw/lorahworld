import { Server as Engine } from "@socket.io/bun-engine";
import {
  ServerConfigLoader,
  type LorahworldServerConfig,
} from "@/utils/config";
import GameLoop from "./game-loop";
import LorahworldServer from "@/lorahworld-server";
import { log, verbose, error } from "@/utils/logger";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "./game-state";
import debugLogGameState from "@/utils/debug-log-game-state";

const { debug, game_server_port, ticks_per_game_day }: LorahworldServerConfig =
  ServerConfigLoader.load();

verbose("Setting up Lorahworld server...");

const server = LorahworldServer.setupServer();

if (debug) {
  verbose("Connecting Lorahworld server to Socket.IO Bun Engine...");
}

const engine = new Engine({
  path: "/lorahworld.socket/",
  cors: {
    origin: "*",
  },
});

server.bind(engine);

verbose("Engine ready. Setting up game loop...");

// Initialize game loop runnner
const gameLoop = new GameLoop(server, {
  onStartTick: (state: ILorahworldServerGameState): void => {
    const server_time: number = state.server_time;
    if (debug && server_time % ticks_per_game_day === 0) {
      if (server_time === 0) {
        verbose("Start of game history! Game Tick = 0");
      }
      const fullDaysPassed: number = server_time / ticks_per_game_day;
      if (fullDaysPassed > 0) {
        verbose(`${fullDaysPassed} days have passed!`);
      }
      verbose(`Start of day ${fullDaysPassed}`);
    }

    if (
      debug &&
      server_time % Math.round(ticks_per_game_day / 24) === 0 &&
      server_time > 0
    ) {
      verbose(`One game hour has passed! Game Tick = ${server_time}`);
    }
  },
  onFinishTick: (state: ILorahworldServerGameState): void => {
    if (debug && state.server_time % 250 === 0) {
      debugLogGameState(state, "tick_end");
    }
  },
});

gameLoop.setupEventListeners();

function startGame(): void {
  verbose("startGame()");
  gameLoop.start(LorahworldServerGameStateBuilder.defaultGameState);
  return;
}

startGame();

export default {
  port: game_server_port,
  ...engine.handler(),
  idleTimeout: 30, // must be greater than the "pingInterval" option of the engine, which defaults to 25 seconds
};
