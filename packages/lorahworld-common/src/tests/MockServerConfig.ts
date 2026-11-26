import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
  DefaultClientMaxRenderDistance,
  IN_GAME_DAY_TICKS,
  type LorahworldServerConfig,
} from "@/LorahworldServerConfig";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@/Terrain/ChunkTerrainGenerator";
import { DEFAULT_WORLD_MOVEMENT_FRICTION } from "@/WorldDefinition";
import { DEFAULT_ATMOSPHERE_TYPE_ID } from "@/Atmosphere/AtmosphereType";

export const MockServerConfig: LorahworldServerConfig = {
  environment: 'test',
  api_server_id: "lorahworld-server",
  max_health: 100,
  max_mana: 100,
  debug: false,
  tickrate: 40,
  max_players: 8,
  respawn_time: 10,
  ticks_per_game_day: IN_GAME_DAY_TICKS,
  server_name: "@lorahworld/server",
  game_server_port: 4869,
  chunk_size: DefaultChunkSize,
  chunk_render_distance: DefaultChunkRenderDistance,
  client_max_render_distance: DefaultClientMaxRenderDistance,
  default_terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
  default_world_id: "lorahworld",
  default_mob_spawning: "standard",
  default_mob_despawning: "distant",
  default_inventory_on_death: "keep_all",
  default_ground_friction: DEFAULT_WORLD_MOVEMENT_FRICTION.ground_friction,
  default_air_friction: DEFAULT_WORLD_MOVEMENT_FRICTION.air_friction,
  default_atmosphere: DEFAULT_ATMOSPHERE_TYPE_ID,
  default_dungeon_portals: "enabled",
  default_building: "enabled",
  default_pvp: "enabled",
};

export default MockServerConfig;
