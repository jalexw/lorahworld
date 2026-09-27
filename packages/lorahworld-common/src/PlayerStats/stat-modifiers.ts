// stat-modifiers.ts
//
// How stats change the numbers the rest of the game runs on. Every formula
// is a ratio against PLAYER_STAT_BASE_VALUE, so a stat at its base value is
// a no-op and the shared tuning constants (melee damage, spell damage, mob
// attack damage, movement force, max health, the sprint stamina pool)
// describe a fresh character exactly. These are pure and shared: the server simulation applies them,
// the client reads them for prediction (speed) and for the wiki.

import type { PlayerStatId } from "./PlayerStatId";
import type { PlayerStats } from "./PlayerStatsSchema";
import {
  PLAYER_STAT_BASE_VALUE,
  PLAYER_STAT_MIN_VALUE,
} from "./player-stat-registry";

/** A stat's ratio against the base value (1 at base, 2 at double). */
export function getPlayerStatRatio(stats: PlayerStats, stat_id: PlayerStatId): number {
  const value: number = stats[stat_id];
  if (!Number.isFinite(value)) {
    return 1;
  }
  return Math.max(PLAYER_STAT_MIN_VALUE, value) / PLAYER_STAT_BASE_VALUE;
}

/** Damage dealt by a melee swing, scaled by the attacker's Attack stat. */
export function scaleMeleeDamage(baseDamage: number, attacker: PlayerStats): number {
  return baseDamage * getPlayerStatRatio(attacker, "attack");
}

/**
 * Damage dealt by a spell, scaled by whichever magic stat governs it (a
 * spell names its `governing_stat` in the spell registry).
 */
export function scaleSpellDamage(
  baseDamage: number,
  caster: PlayerStats,
  governing_stat: PlayerStatId,
): number {
  return baseDamage * getPlayerStatRatio(caster, governing_stat);
}

/**
 * Health restored by a spell, scaled by whichever magic stat governs it the
 * same way {@link scaleSpellDamage} scales a damaging spell (a healing spell
 * names Life Magic as its `governing_stat`).
 */
export function scaleSpellHealing(
  baseHealing: number,
  caster: PlayerStats,
  governing_stat: PlayerStatId,
): number {
  return baseHealing * getPlayerStatRatio(caster, governing_stat);
}

/**
 * Damage a player actually takes from a hit, after their Defense stat: the
 * incoming amount divided by the defense ratio, so double the base defense
 * halves every hit and half of it doubles them.
 */
export function mitigateDamageByDefense(incomingDamage: number, target: PlayerStats): number {
  return incomingDamage / getPlayerStatRatio(target, "defense");
}

/** Multiplier on the movement force the physics applies for this player. */
export function getMovementSpeedMultiplier(stats: PlayerStats): number {
  return getPlayerStatRatio(stats, "speed");
}

/** A player's maximum health: the server's configured maximum scaled by Stamina. */
export function scaleMaxHealth(configuredMaxHealth: number, stats: PlayerStats): number {
  return configuredMaxHealth * getPlayerStatRatio(stats, "stamina");
}

/**
 * A player's sprint stamina pool: the base pool scaled by Stamina, so double
 * the base stat sprints twice as long (see `physics/SprintStamina.ts`).
 */
export function scaleMaxStamina(baseMaxStamina: number, stats: PlayerStats): number {
  return baseMaxStamina * getPlayerStatRatio(stats, "stamina");
}
