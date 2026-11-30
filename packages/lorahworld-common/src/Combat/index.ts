export {
  MELEE_ATTACK_DAMAGE,
  MELEE_ATTACK_RANGE,
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_VERTICAL_REACH,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  SPELL_CAST_FORWARD_OFFSET,
  MANA_REGEN_PER_SECOND,
  MAX_HOSTILE_MOBS_PER_WORLD,
  MAX_PASSIVE_MOBS_PER_WORLD,
  MOB_SPAWN_INTERVAL_SECONDS,
  MOB_SPAWN_MIN_RADIUS,
  MOB_SPAWN_MAX_RADIUS,
  MOB_SPAWN_PLACEMENT_ATTEMPTS,
  MOB_DESPAWN_DISTANCE,
  MOB_DESPAWN_AFTER_SECONDS,
  MOB_DAYLIGHT_DESPAWN_DISTANCE,
  MOB_FLEE_SECONDS,
  MOB_WANDER_CHANGE_MIN_SECONDS,
  MOB_WANDER_CHANGE_MAX_SECONDS,
  SKY_BARRAGE_SLANT,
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
  mobTemperaments,
  mobSpawnLights,
  MOB_TYPES,
  getMobTypeDefinition,
  listMobTypeDefinitions,
  getMobEquipmentLoadout,
  GOBLIN_ARROW_DROP_CHANCE,
  GOBLIN_ARROW_DROP_RANGE,
  GOBLIN_HUNTING_BOW_DROP_CHANCE,
  GOBLIN_LONGBOW_DROP_CHANCE,
  GOBLIN_IRON_SWORD_DROP_CHANCE,
  GOBLIN_IRON_BATTLEAXE_DROP_CHANCE,
  GOBLIN_HOE_DROP_CHANCE,
  GOBLIN_WHEAT_SEEDS_DROP_CHANCE,
  GOBLIN_WHEAT_SEEDS_DROP_RANGE,
  GOBLIN_TORCH_DROP_CHANCE,
  GOBLIN_TORCH_DROP_RANGE,
} from "./MobType";
export type {
  MobTypeId,
  MobTypeDefinition,
  MobTemperament,
  MobSpawnLight,
  IMobRangedAttack,
  IMobVariantDefinition,
} from "./MobType";
export {
  DEER_MEAT_DROP_RANGE,
  DEER_BODY_SCALE,
  RABBIT_MEAT_DROP_CHANCE,
  RABBIT_VARIANTS,
  TURKEY_MEAT_DROP_RANGE,
  TURKEY_SPAWN_TERRAIN,
  TURKEY_VARIANTS,
} from "./animal-mob-types";
export type { RabbitVariantId, TurkeyVariantId } from "./animal-mob-types";
export {
  SHEEP_MEAT_DROP_RANGE,
  SHEEP_SPAWN_TERRAIN,
  SHEEP_VARIANTS,
  SHEEP_FLEECE,
} from "./sheep-mob-type";
export type { SheepVariantId } from "./sheep-mob-type";
export {
  SHEARING_REACH,
  SHEARING_VERTICAL_REACH,
  isWithinShearingReach,
  isMobShorn,
  fleeceRegrownTick,
} from "./mob-fleece";
export type { IMobFleeceDefinition } from "./mob-fleece";
export {
  MOUNTAIN_GOAT_MEAT_DROP_RANGE,
  MOUNTAIN_GOAT_SPAWN_TERRAIN,
  MOUNTAIN_GOAT_VARIANTS,
} from "./mountain-goat-mob-type";
export type { MountainGoatVariantId } from "./mountain-goat-mob-type";
export {
  PENGUIN_MEAT_DROP_CHANCE,
  PENGUIN_SPAWN_TERRAIN,
  PENGUIN_VARIANTS,
} from "./penguin-mob-type";
export type { PenguinVariantId } from "./penguin-mob-type";
export {
  CAMEL_MEAT_DROP_RANGE,
  CAMEL_SPAWN_TERRAIN,
  CAMEL_VARIANTS,
} from "./camel-mob-type";
export type { CamelVariantId } from "./camel-mob-type";
export {
  BEAR_MAX_PER_WORLD,
  BEAR_MEAT_DROP_RANGE,
  BEAR_VARIANTS,
} from "./bear-mob-type";
export type { BearVariantId } from "./bear-mob-type";
export {
  SKELETON_ARROW_DROP_CHANCE,
  SKELETON_ARROW_DROP_RANGE,
  SKELETON_HIT_RADIUS,
  SKELETON_HITBOX_CENTER_HEIGHT,
} from "./skeleton-mob-type";
export {
  CAVE_SPIDER_HIT_RADIUS,
  CAVE_SPIDER_HITBOX_CENTER_HEIGHT,
  BROODMOTHER_BODY_SCALE,
} from "./spider-mob-types";
export {
  WRAITH_WIND_STAFF_DROP_CHANCE,
  WRAITH_HIT_RADIUS,
  WRAITH_HITBOX_CENTER_HEIGHT,
  WRAITH_CAST_HEIGHT,
} from "./wraith-mob-type";
export {
  TRAINING_DUMMY_HIT_RADIUS,
  TRAINING_DUMMY_HITBOX_CENTER_HEIGHT,
} from "./training-dummy-mob-type";
export {
  STONE_GOLEM_STONE_DROP_RANGE,
  STONE_GOLEM_HIT_RADIUS,
  STONE_GOLEM_HITBOX_CENTER_HEIGHT,
} from "./stone-golem-mob-type";
export {
  HELLHOUND_MEAT_DROP_CHANCE,
  HELLHOUND_HIT_RADIUS,
  HELLHOUND_HITBOX_CENTER_HEIGHT,
} from "./hellhound-mob-type";
export {
  DREAD_KNIGHT_IRON_SWORD_DROP_CHANCE,
  DREAD_KNIGHT_HIT_RADIUS,
  DREAD_KNIGHT_HITBOX_CENTER_HEIGHT,
} from "./dread-knight-mob-type";
export {
  DEMON_KING_IRON_SWORD_DROP_CHANCE,
  DEMON_KING_HIT_RADIUS,
  DEMON_KING_HITBOX_CENTER_HEIGHT,
  DEMON_KING_CAST_HEIGHT,
} from "./demon-king-mob-type";
export {
  MOB_VARIANT_ID_PATTERN,
  createMobVariantIdSchema,
  listMobVariants,
  getDefaultMobVariant,
  resolveMobVariant,
  rollMobVariantId,
  getMobVariantShare,
} from "./mob-variants";
export { pickWeighted, getWeightedShare } from "./weighted-pick";
export type { IWeighted } from "./weighted-pick";
export {
  MOB_POPULATION_CAPS,
  MOB_SPAWNING_TEMPERAMENTS,
  isMobTemperamentAllowed,
  allowsAnyMobs,
  getMobSpawnLight,
  listAmbientSpawnPool,
  canMobSpawnOnTerrain,
  filterMobsSpawningOnTerrain,
  getMobSpawnShare,
  pickWeightedMobType,
  countMobsByTemperament,
  countMobsOfType,
  hasMobPopulationRoom,
} from "./mob-spawn-pool";
export {
  getMoonlitMobPopulationCaps,
  getMoonlitMobSpawnIntervalSeconds,
} from "./moonlit-mob-spawning";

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
  FIRE_SPELLS,
  WATER_SPELLS,
  WIND_SPELLS,
  EARTH_SPELLS,
  LIFE_SPELLS,
  ARCANE_SPELLS,
  FROST_SPELLS,
  ENCHANTMENT_SPELLS,
  getSpellDefinition,
  listSpellDefinitions,
  getSpellProjectile,
  getSpellProjectileCount,
} from "./Spell";
export type {
  SpellId,
  SpellDefinition,
  SpellEffect,
  SpellProjectileConfig,
  SpellSelfHealConfig,
  SpellSelfRegenConfig,
  SpellFlowerFieldConfig,
  SpellSelfBuffConfig,
  SpellAuraBuffConfig,
  SpellAuraHealConfig,
  SpellAreaStrikeConfig,
  SpellChainStrikeConfig,
  SpellBlinkConfig,
  SpellGrowCropsConfig,
  SpellPathStrike,
  SpellConeStrikeConfig,
  SpellZoneConfig,
  SpellSkyBarrageConfig,
  SpellEffectKind,
} from "./Spell";
export {
  MIN_SPELL_MANA_COST_MULTIPLIER,
  MIN_SPELL_COOLDOWN_MULTIPLIER,
  NEUTRAL_SPELL_MODIFIERS,
  spellModifiersFromTotals,
  resolveSpellModifiers,
  getSpellManaCost,
  getSpellCooldownSeconds,
  getSpellRecastSeconds,
  applySpellFocus,
} from "./spell-modifiers";
export type { ISpellModifiers } from "./spell-modifiers";

export {
  meleeStrikeIds,
  isMeleeStrikeId,
  MELEE_STRIKES,
  DEFAULT_MELEE_STRIKE_ID,
  getMeleeStrikeDefinition,
  listMeleeStrikeDefinitions,
} from "./MeleeStrike";
export type { MeleeStrikeId, MeleeStrikeDefinition } from "./MeleeStrike";
export {
  MIN_MELEE_COOLDOWN_MULTIPLIER,
  resolveMeleeStrike,
} from "./melee-modifiers";
export type { IResolvedMeleeStrike } from "./melee-modifiers";

export {
  isTargetInMeleeArc,
  smallestAngleDelta,
  distancePointToSegment,
  aimDirection,
  getFanYawOffsets,
} from "./combat-math";
export type { IMeleeArcTestOpts } from "./combat-math";

export {
  getProjectilePositionAt,
  getProjectileVelocityAt,
  stepProjectileFlight,
} from "./projectile-flight";

export { serverMobStateSchema } from "./ServerMobState";
export type { ServerMobState } from "./ServerMobState";

export {
  serverProjectileStateSchema,
  projectileImpactSchema,
  projectileStatusGrantSchema,
  getProjectileImpactAmount,
  projectileTypeIds,
} from "./ServerProjectileState";
export type {
  ServerProjectileState,
  ProjectileImpact,
  ProjectileTypeId,
} from "./ServerProjectileState";

export { serverSpellZoneStateSchema } from "./ServerSpellZoneState";
export { listSpellStatusGrants } from "./spell-status-grants";
export type { ServerSpellZoneState } from "./ServerSpellZoneState";

export type { TCombatLogEntry, TCombatEntityRef } from "./CombatLogEntry";
