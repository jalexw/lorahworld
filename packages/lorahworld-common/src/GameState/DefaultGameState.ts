import type { ILorahworldServerGameState } from "./game-state-schema";

const DefaultGameState = {
  server_time: 0,
  player_positions: {},
  users: [],
  latest_player_inputs: {},
  player_spawn_locations: {},
  player_scheduled_spawns: {},
  player_appearances: {},
  player_states: {},
  player_last_death: {},
  terrain: {
    terrains: {},
    chunks: {},
  },
} as const satisfies ILorahworldServerGameState;

export { DefaultGameState, DefaultGameState as default };
