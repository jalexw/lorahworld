// player-stamina.ts
//
// A player's sprint stamina as the game state holds it: the pool size comes
// from their Stamina stat and their stamina skills (Endurance, Marathoner),
// and what is left rides on their movement data (advanced every fixed
// physics step, see physics/SprintStamina.ts). The pool reaches client
// prediction as `max_stamina` on `playerMoved`.

import type { ILorahworldServerGameState } from "../game-state-schema";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { scaleMaxStamina } from "@/PlayerStats/stat-modifiers";
import { resolveBodyModifiers } from "@/PlayerStats/body-modifiers";
import {
  SPRINT_STAMINA_BASE_MAX,
  resolveSprintStamina,
  type ISprintStamina,
} from "@/physics/SprintStamina";

/**
 * The player's stamina pool: the base pool scaled by their Stamina stat
 * (the default stat block stands in for a uid mid-leave), then by their
 * sprint stamina skills.
 */
export function getPlayerMaxStamina(
  state: ILorahworldServerGameState,
  uid: string,
): number {
  return (
    scaleMaxStamina(
      SPRINT_STAMINA_BASE_MAX,
      state.player_stats[uid] ?? createDefaultPlayerStats(),
    ) * resolveBodyModifiers(state.player_skills[uid]).sprint_stamina_multiplier
  );
}

/** The stamina the player's next step starts from (full if never stepped). */
export function getPlayerSprintStamina(
  state: ILorahworldServerGameState,
  uid: string,
): ISprintStamina {
  const movement = state.player_positions[uid];
  return resolveSprintStamina(
    {
      stamina: movement?.stamina,
      exhausted: movement?.stamina_exhausted,
    },
    getPlayerMaxStamina(state, uid),
  );
}

export interface IPlayerStaminaSnapshot {
  stamina: number;
  max_stamina: number;
  stamina_exhausted: boolean;
}

/** The player's stamina as `playerMoved` announces it. */
export function snapshotPlayerStamina(
  state: ILorahworldServerGameState,
  uid: string,
): IPlayerStaminaSnapshot {
  const { stamina, exhausted } = getPlayerSprintStamina(state, uid);
  return {
    stamina,
    max_stamina: getPlayerMaxStamina(state, uid),
    stamina_exhausted: exhausted,
  };
}
