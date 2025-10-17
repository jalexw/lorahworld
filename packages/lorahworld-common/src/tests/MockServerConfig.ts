import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
  IN_GAME_DAY_TICKS,
  type LorahworldServerConfig,
} from "@/LorahworldServerConfig";

export const MockServerConfig: LorahworldServerConfig = {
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
};

export default MockServerConfig;
