// player-vitals.ts
//
// A player's maximum health as the game state holds it: the configured
// maximum scaled by their Stamina stat, then by their health skills (the
// stamina tree's Vigor and Unbreakable). Written into `player_states` at
// every spawn, and refreshed the moment a skill that changes it is learned
// or reset, so the HUD's bar (which only sees the broadcast) follows.

import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import { resolveBodyModifiers } from "@/PlayerStats/body-modifiers";
import { scaleMaxHealth } from "@/PlayerStats/stat-modifiers";
import type { ILorahworldServerGameState } from "../game-state-schema";
import {
  getPlayerSkillsForCombat,
  getPlayerStatsForCombat,
} from "./combat-simulation-opts";

export function getPlayerMaxHealth(
  state: ILorahworldServerGameState,
  config: Pick<LorahworldServerConfig, "max_health">,
  uid: string,
): number {
  return (
    scaleMaxHealth(config.max_health, getPlayerStatsForCombat(state, uid)) *
    resolveBodyModifiers(getPlayerSkillsForCombat(state, uid)).max_health_multiplier
  );
}

/**
 * Bring a living player's `max_health` in line with their stats and skills.
 * A higher maximum keeps the health they were missing (a player at full
 * health stays full); a lower one caps their health. The dead are left
 * alone — their next spawn works it out afresh.
 */
export function refreshPlayerMaxHealth(
  state: ILorahworldServerGameState,
  config: Pick<LorahworldServerConfig, "max_health">,
  uid: string,
): void {
  const playerState = state.player_states[uid];
  if (!playerState || playerState.health <= 0) {
    return;
  }
  const next: number = getPlayerMaxHealth(state, config, uid);
  const previous: number = playerState.max_health;
  if (next === previous) {
    return;
  }
  playerState.max_health = next;
  playerState.health = Math.min(
    next,
    playerState.health + Math.max(0, next - previous),
  );
}
