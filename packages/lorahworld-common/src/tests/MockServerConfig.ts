import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
  IN_GAME_DAY_TICKS,
  type LorahworldServerConfig,
} from "@/LorahworldServerConfig";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@/Terrain/ChunkTerrainGenerator";

export const MockServerConfig: LorahworldServerConfig = {
  environment: 'test',
  api_server_id: "00000000-0000-0000-0000-000000000000",
  max_health: 100,
  debug: false,
  tickrate: 25,
  max_players: 8,
  respawn_time: 10,
  ticks_per_game_day: IN_GAME_DAY_TICKS,
  server_name: "@lorahworld/server",
  game_server_port: 4869,
  chunk_size: DefaultChunkSize,
  chunk_render_distance: DefaultChunkRenderDistance,
  default_terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
  default_world_id: "lorahworld"
};

export default MockServerConfig;
