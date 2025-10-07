import {
  createLorahworldServerConfigSchema,
  type LorahworldServerConfig,
  IN_GAME_DAY_TICKS,
} from "@lorahworld/common/LorahworldServerConfig";
import { z } from "zod";

const SERVER_NAME = "lorahworld-server" as const satisfies string;

export const serverConfigSchema = createLorahworldServerConfigSchema(z);

export type { LorahworldServerConfig };

const DEFAULT_SERVER_TICKRATE = 25 as const satisfies number;

function parsePort(): number {
  const PORT_ENV_VAR = process.env.PORT;
  if (!PORT_ENV_VAR) {
    throw new Error(
      `${SERVER_NAME} did not receive port number to listen on! Ensure environment variable 'PORT' is set!`,
    );
  }
  const parsed = Number.parseInt(PORT_ENV_VAR);
  if (isNaN(parsed)) {
    throw new TypeError(
      `${SERVER_NAME} received invalid port number to listen on!`,
    );
  }
  return parsed satisfies number;
}

function parseServerConfig(): LorahworldServerConfig {
  let tickrate: number = DEFAULT_SERVER_TICKRATE;
  if (process.env.TICKRATE && typeof process.env.TICKRATE === "string") {
    const parsed_tickrate = Number.parseInt(process.env.TICKRATE);
    if (isNaN(parsed_tickrate)) {
      throw new TypeError(
        "Failed to parse tickrate for server from environment variables!",
      );
    }
    tickrate = parsed_tickrate;
  }

  return {
    tickrate,
    ticks_per_game_day: IN_GAME_DAY_TICKS,
    debug: process.env.DEBUG === "true",
    game_server_port: parsePort(),
    server_name: SERVER_NAME,
  };
}

export class ServerConfigLoader {
  private config: LorahworldServerConfig;
  private static instance: ServerConfigLoader;

  private constructor() {
    this.config = parseServerConfig();
  }

  public static load(): LorahworldServerConfig {
    if (!ServerConfigLoader.instance) {
      ServerConfigLoader.instance = new ServerConfigLoader();
    }
    return ServerConfigLoader.instance.config;
  }
}

export default ServerConfigLoader;
