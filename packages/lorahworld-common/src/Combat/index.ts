export {
  MELEE_ATTACK_DAMAGE,
  MELEE_ATTACK_RANGE,
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_VERTICAL_REACH,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  SPELL_CAST_HEIGHT,
  SPELL_CAST_FORWARD_OFFSET,
  MANA_REGEN_PER_SECOND,
  PLAYER_HITBOX_RADIUS,
  PLAYER_HITBOX_CENTER_HEIGHT,
  MAX_MOBS_PER_WORLD,
  MOB_SPAWN_INTERVAL_SECONDS,
  MOB_SPAWN_MIN_RADIUS,
  MOB_SPAWN_MAX_RADIUS,
  MOB_DESPAWN_DISTANCE,
  MOB_DESPAWN_AFTER_SECONDS,
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  secondsToTicks,
} from "./combat-constants";

export {
  getSpellCastHeight,
  getPlayerHitboxRadius,
  getPlayerHitboxCenterHeight,
} from "./character-metrics";
export type { THeightScaledAppearance } from "./character-metrics";

export {
  mobTypeIds,
  isMobTypeId,
  MOB_TYPES,
  getMobTypeDefinition,
  listMobTypeDefinitions,
} from "./MobType";
export type {
  MobTypeId,
  MobTypeDefinition,
  IMobRangedAttack,
} from "./MobType";

export { GOBLIN_APPEARANCE } from "./goblin-appearance";
export { EVIL_WIZARD_APPEARANCE } from "./evil-wizard-appearance";
export {
  createCombatEntityRefSchema,
  isSameCombatEntity,
} from "./CombatEntityRef";

export {
  spellIds,
  isSpellId,
  SPELLS,
  getSpellDefinition,
  listSpellDefinitions,
  getSpellProjectile,
} from "./Spell";
export type {
  SpellId,
  SpellDefinition,
  SpellEffect,
  SpellProjectileConfig,
  SpellSelfHealConfig,
} from "./Spell";

export {
  isTargetInMeleeArc,
  smallestAngleDelta,
  distancePointToSegment,
  aimDirection,
} from "./combat-math";
export type { IMeleeArcTestOpts } from "./combat-math";

export { serverMobStateSchema } from "./ServerMobState";
export type { ServerMobState } from "./ServerMobState";

export {
  serverProjectileStateSchema,
  projectileImpactSchema,
  projectileTypeIds,
} from "./ServerProjectileState";
export type {
  ServerProjectileState,
  ProjectileImpact,
  ProjectileTypeId,
} from "./ServerProjectileState";

export type { TCombatLogEntry, TCombatEntityRef } from "./CombatLogEntry";
