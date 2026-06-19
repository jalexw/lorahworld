import {
  createLorahworldServerConfigSchema,
  type LorahworldServerConfig,
  IN_GAME_DAY_TICKS,
  DefaultChunkSize,
  DefaultChunkRenderDistance,
} from "@lorahworld/common/LorahworldServerConfig";
import {
  DEFAULT_TERRAIN_GENERATOR_ID,
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
} from "@lorahworld/common/ChunkTerrainGenerator";
import { MAX_WORLD_ID_LENGTH } from "@lorahworld/common/WorldDefinition";
import { ApiServerId, getAppEnvironment, getSchemavaultsApiServerId } from "@schemavaults/auth-server-sdk";
import { z } from "zod";
import BLANK_EXAMPLE_UUID from "./blank-example-uuid";

const SERVER_NAME = "lorahworld-server" as const satisfies string;

export const serverConfigSchema = createLorahworldServerConfigSchema(z);

export type { LorahworldServerConfig };

const DEFAULT_SERVER_TICKRATE = 25 as const satisfies number;
const DEFAULT_MAX_PLAYERS = 8 as const satisfies number;
const DEFAULT_WORLD_ID = "lorahworld" as const satisfies string;

function parseDefaultWorldId(): string {
  const world_id = process.env.DEFAULT_WORLD_ID?.trim() || DEFAULT_WORLD_ID;
  if (world_id.length > MAX_WORLD_ID_LENGTH) {
    throw new TypeError(
      `Environment variable 'WORLD_ID' must not exceed ${MAX_WORLD_ID_LENGTH} characters!`,
    );
  }
  return world_id;
}

function parseTerrainGeneratorId(): string {
  const terrain_generator =
    process.env.DEFAULT_TERRAIN_GENERATOR?.trim() || DEFAULT_TERRAIN_GENERATOR_ID;
  if (!isKnownTerrainGeneratorId(terrain_generator)) {
    throw new TypeError(
      `Environment variable 'TERRAIN_GENERATOR' references unknown terrain generator '${terrain_generator}'! Known generators: ${listTerrainGeneratorIds().join(", ")}`,
    );
  }
  return terrain_generator;
}

function parsePort(): number {
  let PORT_ENV_VAR = process.env.PORT;
  if (!PORT_ENV_VAR) {
    if (process.env.NODE_ENV !== "test") {
      throw new Error(
        `${SERVER_NAME} did not receive port number to listen on! Ensure environment variable 'PORT' is set!`,
      );
    } else {
      PORT_ENV_VAR = "4269";
    }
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

  const debug: boolean =
    typeof process.env.DEBUG === "string" && process.env.DEBUG.includes("true");
  const environment = getAppEnvironment();

  let api_server_id: ApiServerId;
  try {
    api_server_id = getSchemavaultsApiServerId();
  } catch (e: unknown) {
    if (environment === 'test') {
      api_server_id = BLANK_EXAMPLE_UUID
    } else {
      throw e;
    }
  }

  return {
    environment,
    api_server_id,
    tickrate,
    ticks_per_game_day: IN_GAME_DAY_TICKS,
    debug,
    game_server_port: parsePort(),
    server_name: SERVER_NAME,
    max_players: DEFAULT_MAX_PLAYERS,
    respawn_time: tickrate * 2,
    max_health: 100,
    chunk_size: DefaultChunkSize,
    chunk_render_distance: DefaultChunkRenderDistance,
    default_world_id: parseDefaultWorldId(),
    default_terrain_generator: parseTerrainGeneratorId(),
  } as const satisfies LorahworldServerConfig;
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
