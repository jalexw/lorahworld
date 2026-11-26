// default-game-server-config.ts
//
// A complete game server config with every setting at its default, for
// hosts that have no environment to read one from (a game played offline in
// the browser) and for tests. The dedicated server builds its own from its
// environment variables (apps/lorahworld-server/src/utils/config.ts).

import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
  DefaultClientMaxRenderDistance,
  IN_GAME_DAY_TICKS,
  type LorahworldServerConfig,
} from "@lorahworld/common/LorahworldServerConfig";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";
import {
  DEFAULT_BUILDING_SETTING,
  DEFAULT_DUNGEON_PORTALS_SETTING,
  DEFAULT_INVENTORY_ON_DEATH_SETTING,
  DEFAULT_MOB_DESPAWNING_SETTING,
  DEFAULT_MOB_SPAWNING_SETTING,
  DEFAULT_PVP_SETTING,
  DEFAULT_WORLD_ID,
  DEFAULT_WORLD_MOVEMENT_FRICTION,
} from "@lorahworld/common/WorldDefinition";
import { DEFAULT_ATMOSPHERE_TYPE_ID } from "@lorahworld/common/Atmosphere";

export const DEFAULT_GAME_SERVER_NAME = "lorahworld-server" as const satisfies string;
export const DEFAULT_GAME_SERVER_TICKRATE = 40 as const satisfies number;
export const DEFAULT_GAME_SERVER_MAX_PLAYERS = 8 as const satisfies number;
export const DEFAULT_GAME_SERVER_PORT = 4269 as const satisfies number;

/** The default config, with `overrides` laid over it. */
export function createDefaultGameServerConfig(
  overrides: Partial<LorahworldServerConfig> = {},
): LorahworldServerConfig {
  const tickrate: number = overrides.tickrate ?? DEFAULT_GAME_SERVER_TICKRATE;
  return {
    environment: "production",
    api_server_id: DEFAULT_GAME_SERVER_NAME,
    ticks_per_game_day: IN_GAME_DAY_TICKS,
    debug: false,
    game_server_port: DEFAULT_GAME_SERVER_PORT,
    server_name: DEFAULT_GAME_SERVER_NAME,
    max_players: DEFAULT_GAME_SERVER_MAX_PLAYERS,
    respawn_time: tickrate * 2,
    max_health: 100,
    max_mana: 100,
    chunk_size: DefaultChunkSize,
    chunk_render_distance: DefaultChunkRenderDistance,
    client_max_render_distance: DefaultClientMaxRenderDistance,
    default_world_id: DEFAULT_WORLD_ID,
    default_terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
    default_mob_spawning: DEFAULT_MOB_SPAWNING_SETTING,
    default_mob_despawning: DEFAULT_MOB_DESPAWNING_SETTING,
    default_ground_friction: DEFAULT_WORLD_MOVEMENT_FRICTION.ground_friction,
    default_air_friction: DEFAULT_WORLD_MOVEMENT_FRICTION.air_friction,
    default_atmosphere: DEFAULT_ATMOSPHERE_TYPE_ID,
    default_inventory_on_death: DEFAULT_INVENTORY_ON_DEATH_SETTING,
    default_dungeon_portals: DEFAULT_DUNGEON_PORTALS_SETTING,
    default_building: DEFAULT_BUILDING_SETTING,
    default_pvp: DEFAULT_PVP_SETTING,
    ...overrides,
    tickrate,
  };
}

export default createDefaultGameServerConfig;
