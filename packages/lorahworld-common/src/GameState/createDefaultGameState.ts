import {
  DEFAULT_MOB_SPAWNING_SETTING,
  type MobSpawningSetting,
  type WorldId,
} from "@/WorldDefinition";
import type { ILorahworldServerGameState } from "./game-state-schema";

export function createDefaultGameState(
  world: WorldId,
  mob_spawning: MobSpawningSetting = DEFAULT_MOB_SPAWNING_SETTING,
) {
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
    projectiles: {},
    mob_spawning,
    player_inventories: {},
    dropped_items: {},
    player_stats: {},
  };
  return defaultGameState;
}

export default createDefaultGameState;
