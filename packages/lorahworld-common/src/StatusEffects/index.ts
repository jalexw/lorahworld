// Status effects — timed buffs on players and debuffs on mobs, laid by
// spells (`@/Combat/spells`) and read where the simulation resolves what
// they change.

export { statusEffectIds, isStatusEffectId } from "./StatusEffectId";
export type { StatusEffectId } from "./StatusEffectId";
export type {
  StatusEffectDefinition,
  StatusEffectTarget,
  StatusEffectMagnitude,
  StatusEffectMagnitudeFormat,
} from "./StatusEffectDefinition";
export {
  STATUS_EFFECTS,
  getStatusEffectDefinition,
  listStatusEffectDefinitions,
  listStatusEffectsFor,
  getDefaultStatusEffectMagnitude,
  formatStatusEffectMagnitude,
} from "./status-effect-registry";
export { PLAYER_BUFF_STATUS_EFFECTS } from "./effects/player-buffs";
export { MOB_DEBUFF_STATUS_EFFECTS } from "./effects/mob-debuffs";
export {
  MAX_STATUS_EFFECTS_PER_ENTITY,
  statusEffectInstanceSchema,
  statusEffectListSchema,
} from "./StatusEffectInstance";
export type {
  StatusEffectInstance,
  StatusEffectList,
  IStatusEffectReading,
  TStatusEffectReadings,
} from "./StatusEffectInstance";
export type { IStatusEffectGrant } from "./StatusEffectGrant";
export {
  findStatusEffect,
  hasStatusEffect,
  getStatusEffectMagnitude,
  applyStatusEffect,
  removeStatusEffect,
  setStatusEffectMagnitude,
  isStatusEffectExpired,
  pruneExpiredStatusEffects,
  getStatusEffectSecondsLeft,
} from "./status-effect-instances";
export {
  FEATHERFALL_FALL_GRAVITY_MULTIPLIER,
  resolvePlayerMovementEffects,
} from "./movement-effects";
export {
  MIN_STATUS_DAMAGE_TAKEN_MULTIPLIER,
  getOutgoingDamageMultiplier,
  getStatusDamageTakenMultiplier,
  getManaRegenMultiplier,
  isConcealed,
  breathesWater,
  absorbWithBarrier,
  isMobBound,
  getMobMovementMultiplier,
  getFlameWardRetaliation,
  FLAME_WARD_BURN,
} from "./combat-effects";
export type { IBarrierAbsorption } from "./combat-effects";
