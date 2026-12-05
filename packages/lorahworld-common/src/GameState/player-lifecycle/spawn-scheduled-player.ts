// spawn-scheduled-player.ts
//
// A player's scheduled spawn coming due: their body stood at the spot chosen
// when it was scheduled, with fresh vitals (or, on a rejoining character's
// first spawn, the vitals they left with).

import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import { bodyClearHeight } from "@/physics/collision";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import isValidUuid from "@/isValidUuid";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { PlayerResumeState } from "../PlayerResumeState";
import { worldCollisionForGameState } from "../ground-sampler";
import { getPlayerMaxHealth } from "../simulation/player-vitals";

export interface ISpawnVitals {
  health: number;
  mana: number;
}

/**
 * The vitals a spawn starts with: full ones, except a rejoining character's
 * first spawn, which resumes the vitals they left with (capped by their
 * maximum).
 */
export function spawnVitals(
  max_health: number,
  max_mana: number,
  resume: PlayerResumeState | undefined,
): ISpawnVitals {
  return {
    health: resume?.health !== undefined ? Math.min(resume.health, max_health) : max_health,
    mana: resume?.mana !== undefined ? Math.min(resume.mana, max_mana) : max_mana,
  };
}

/**
 * The state with the player spawned, as a new top-level object for the
 * caller to store. Throws unless the player is in the game with a spawn
 * scheduled for this very tick and a spot to spawn at.
 */
export function spawnScheduledPlayer(
  state: ILorahworldServerGameState,
  config: Pick<LorahworldServerConfig, "max_health" | "max_mana" | "chunk_size">,
  uid: string,
): ILorahworldServerGameState {
  if (typeof uid !== "string" || !isValidUuid(uid)) {
    throw new TypeError("Invalid user ID to spawn into game!");
  }
  if (!state.users.includes(uid)) {
    throw new Error(`Player '${uid}' not found in players list! Can't spawn them!`);
  }
  if (
    !(uid in state.player_scheduled_spawns) ||
    typeof state.player_scheduled_spawns[uid] !== "number"
  ) {
    throw new Error(`Player '${uid}' not found in spawn schedule!`);
  }
  if (state.player_scheduled_spawns[uid] !== state.server_tick) {
    throw new Error(
      "Wrong time to spawn player! Current time does not match specified spawn time!",
    );
  }
  const spawn_location: [number, number, number] | undefined = state.player_spawn_locations[uid];
  if (!spawn_location) {
    throw new Error(`Failed to load spawn location for player '${uid}'`);
  }

  // Max health is the configured maximum scaled by the player's Stamina stat
  // (a no-op at the base value) and their health skills (the stamina tree)
  const max_health: number = getPlayerMaxHealth(state, config, uid);
  const max_mana: number = config.max_mana;
  const vitals: ISpawnVitals = spawnVitals(max_health, max_mana, state.player_resume_states[uid]);
  const player_resume_states: Record<string, PlayerResumeState> = {
    ...state.player_resume_states,
  };
  delete player_resume_states[uid];

  // Stand the body on its footing at the spawn point — on top of any blocks
  // built over it, never inside them
  const [spawn_x, spawn_y, spawn_z] = spawn_location;
  const spawn_position: [number, number, number] = [
    spawn_x,
    bodyClearHeight(
      worldCollisionForGameState(state, config.chunk_size),
      spawn_x,
      spawn_z,
      spawn_y,
      getPlayerCollisionBody(state.player_appearances[uid]),
    ),
    spawn_z,
  ];

  return {
    ...state,
    player_resume_states,
    player_positions: {
      ...state.player_positions,
      [uid]: { uid, position: spawn_position, velocity: [0, 0, 0] },
    },
    player_states: {
      ...state.player_states,
      [uid]: { uid, health: vitals.health, max_health, mana: vitals.mana, max_mana },
    },
  };
}

export default spawnScheduledPlayer;
