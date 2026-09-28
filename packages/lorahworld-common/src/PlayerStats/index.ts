export { playerStatIds, isPlayerStatId } from "./PlayerStatId";
export type { PlayerStatId } from "./PlayerStatId";
export type {
  PlayerStatDefinition,
  PlayerStatCategory,
} from "./PlayerStatDefinition";
export {
  PLAYER_STATS,
  PLAYER_STAT_BASE_VALUE,
  PLAYER_STAT_MIN_VALUE,
  PLAYER_STAT_MAX_VALUE,
  getPlayerStatDefinition,
  listPlayerStatDefinitions,
} from "./player-stat-registry";
export {
  createPlayerStatsSchema,
  createDefaultPlayerStats,
  clampPlayerStatValue,
} from "./PlayerStatsSchema";
export type { PlayerStats } from "./PlayerStatsSchema";
export {
  getPlayerStatRatio,
  scaleMeleeDamage,
  scaleSpellDamage,
  scaleSpellHealing,
  mitigateDamageByDefense,
  getMovementSpeedMultiplier,
  scaleMaxHealth,
  scaleMaxStamina,
} from "./stat-modifiers";
export {
  MIN_DAMAGE_TAKEN_MULTIPLIER,
  NEUTRAL_BODY_MODIFIERS,
  bodyModifiersFromTotals,
  resolveBodyModifiers,
} from "./body-modifiers";
export type { IBodyModifiers } from "./body-modifiers";
