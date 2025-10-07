const SERVER_NAME = "@lorahworld/server" as const satisfies string;

import { Server, type Socket } from "socket.io";
import { Server as Engine } from "@socket.io/bun-engine"
import { ServerConfigLoader, type LorahworldServerConfig } from "./config";
import GameLoop, { spawnPlayer, updatePlayerMovement, removePlayer } from "./game-loop";

const io = new Server()

const engine = new Engine({
  path: "/lorahworld.socket/",
  cors: {
    origin: "*"
  }
});

io.bind(engine);

const { debug }: LorahworldServerConfig = ServerConfigLoader.load();

// Initialize game loop runnner
const gameLoop = new GameLoop(io);

io.on("connection", (socket: Socket) => {
  console.log(`Player connected: ${socket.id}`);

  socket.on("playerJoin", (data) => {
    try {
      const { username, appearance } = data;
      spawnPlayer(socket, username, appearance);
      console.log(`Player ${username} joined the game`);
    } catch (error) {
      console.error("Error handling playerJoin:", error);
    }
  });

  socket.on("playerMove", (data) => {
    if (debug) {
      console.log(`Player ${socket.id} moved to ${data.position}`);
    }
    try {
      const { playerId, position, velocity, animation, timestamp } = data;
      updatePlayerMovement(io, playerId, position, velocity, animation);
    } catch (error) {
      console.error("Error handling playerMove:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log(`Player disconnected: ${socket.id}`);
    removePlayer(io, socket.id);
  });

  socket.on("error", (error) => {
    console.error("Socket error:", error);
  });
});

const port: number = function parsePort(): number {
  const PORT_ENV_VAR = process.env.PORT;
  if (!PORT_ENV_VAR) {
    throw new Error(`${SERVER_NAME} did not receive port number to listen on! Ensure environment variable 'PORT' is set!`)
  }
  const parsed = Number.parseInt(PORT_ENV_VAR);
  if (isNaN(parsed)) {
    throw new TypeError(`${SERVER_NAME} received invalid port number to listen on!`)
  }
  return parsed satisfies number;
 }()

export default {
  port,
  ...engine.handler(),
  idleTimeout: 30, // must be greater than the "pingInterval" option of the engine, which defaults to 25 seconds
};

gameLoop.start()
