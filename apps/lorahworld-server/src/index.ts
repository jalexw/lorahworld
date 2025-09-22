
const SERVER_NAME = "@lorahworld/server" as const satisfies string;

import { Server, type Socket } from "socket.io";
import { Server as Engine } from "@socket.io/bun-engine"
import { ServerConfigLoader, type LorahworldServerConfig } from "./config";
const io = new Server()

const engine = new Engine({
  path: "/lorahworld.socket/",
  cors: {
    origin: "*"
  }
});

io.bind(engine);

const lorahworldServerConfig: LorahworldServerConfig = ServerConfigLoader.load();

io.on("connection", (socket: Socket) => {
  // ...
  console.log("Connection established!")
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
