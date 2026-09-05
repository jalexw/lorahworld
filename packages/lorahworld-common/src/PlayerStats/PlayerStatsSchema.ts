import type { z as zod } from "zod";
import { playerStatIds, type PlayerStatId } from "./PlayerStatId";
import {
  PLAYER_STAT_MAX_VALUE,
  PLAYER_STAT_MIN_VALUE,
  PLAYER_STATS,
} from "./player-stat-registry";

/** A character's stat block: one number per registered stat. */
export type PlayerStats = Record<PlayerStatId, number>;

/**
 * Zod schema for a stat block. Built from the stat id list, so a stat added
 * to the registry is required (and bounds-checked) here automatically.
 */
export function createPlayerStatsSchema(z: typeof zod) {
  const statValueSchema = z
    .number()
    .min(PLAYER_STAT_MIN_VALUE)
    .max(PLAYER_STAT_MAX_VALUE);
  const shape = Object.fromEntries(
    playerStatIds.map((stat_id) => [stat_id, statValueSchema]),
  ) as Record<PlayerStatId, typeof statValueSchema>;
  return z.object(shape).strict();
}

/** The stat block every character starts with: each stat at its base value. */
export function createDefaultPlayerStats(): PlayerStats {
  return Object.fromEntries(
    playerStatIds.map((stat_id) => [stat_id, PLAYER_STATS[stat_id].base_value]),
  ) as PlayerStats;
}

/** Clamp a stat value into the range the schema accepts. */
export function clampPlayerStatValue(value: number): number {
  if (!Number.isFinite(value)) {
    return PLAYER_STAT_MIN_VALUE;
  }
  return Math.min(PLAYER_STAT_MAX_VALUE, Math.max(PLAYER_STAT_MIN_VALUE, value));
}
