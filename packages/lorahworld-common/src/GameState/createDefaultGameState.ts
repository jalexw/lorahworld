import type { WorldId } from "@/WorldDefinition";
import type { ILorahworldServerGameState } from "./game-state-schema";

export function createDefaultGameState(world: WorldId) {
  if (typeof world !== 'string') {
    throw new TypeError("Expected 'world' to be a string!");
  }
  const defaultGameState: ILorahworldServerGameState = {
    world,
    server_tick: 0,
    player_positions: {},
    users: [],
    latest_player_inputs: {},
    player_spawn_locations: {},
    player_scheduled_spawns: {},
    player_states: {},
    player_last_death: {},
    terrain: {
      terrains: {},
      chunks: {},
    },
    blocks: {
      blocks: {},
      chunks: {},
      revision: 0,
    },
    player_appearances: {},
    player_character_ids: {},
    player_character_names: {},
    mobs: {},
    projectiles: {}
  };
  return defaultGameState;
}

export default createDefaultGameState;
