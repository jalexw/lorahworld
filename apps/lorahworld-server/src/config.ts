import {
  createLorahworldServerConfigSchema,
  type LorahworldServerConfig,
  IN_GAME_DAY_TICKS,
} from "@lorahworld/common/LorahworldServerConfig";
import { z } from "zod";

export const serverConfigSchema = createLorahworldServerConfigSchema(z);

export type { LorahworldServerConfig };

const DEFAULT_SERVER_TICKRATE = 40 as const satisfies number;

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
