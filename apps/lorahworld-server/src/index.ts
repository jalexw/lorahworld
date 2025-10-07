
import { Server as Engine } from "@socket.io/bun-engine"
import { ServerConfigLoader, type LorahworldServerConfig } from "@/utils/config";
import GameLoop, { LorahworldServerGameStateController } from "./game-loop";
import LorahworldServer from "@/lorahworld-server";
import { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import { log, verbose, error } from "@/utils/logger";

const { debug, game_server_port }: LorahworldServerConfig = ServerConfigLoader.load();

verbose("Setting up Lorahworld server...")

const server = LorahworldServer.setupServer();

verbose("Connecting Lorahworld server to Socket.IO Bun Engine...")


const engine = new Engine({
  path: "/lorahworld.socket/",
  cors: {
    origin: "*"
  }
});

server.bind(engine);

verbose("Engine ready. Setting up game loop...")

// Initialize game loop runnner
const gameLoop = new GameLoop(
  server, 
  // Game state management
  new LorahworldServerGameStateController()
);

gameLoop.setupEventListeners();

function startGame(): void {
  verbose("startGame()")
  gameLoop.start({
    initial_tick: 0
  });
  return;
}

startGame();

export default {
  port: game_server_port,
  ...engine.handler(),
  idleTimeout: 30, // must be greater than the "pingInterval" option of the engine, which defaults to 25 seconds
};

