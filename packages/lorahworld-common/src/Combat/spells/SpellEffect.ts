// SpellEffect.ts
//
// What casting a spell does, one config per kind: launch projectiles, heal
// the caster at once or over time, grow flowers, lay buffs on the caster
// or a party, mend a party, strike every mob round a point, chain a bolt
// from mob to mob, blink the caster along their aim (striking what they
// pass), ripen the crops round them, breathe a cone in front of them,
// leave a lingering zone that pulses, or call projectiles down out of the
// sky. Every kind is resolved by `GameState/simulation/apply-cast-spell.ts`.

import type { SpellProjectileConfig } from "./effects/projectile-effect";
import type { SpellSelfHealConfig, SpellSelfRegenConfig, SpellAuraHealConfig } from "./effects/healing-effects";
import type { SpellSelfBuffConfig, SpellAuraBuffConfig } from "./effects/buff-effects";
import type { SpellAreaStrikeConfig, SpellChainStrikeConfig, SpellConeStrikeConfig } from "./effects/strike-effects";
import type { SpellZoneConfig, SpellSkyBarrageConfig } from "./effects/field-effects";
import type { SpellFlowerFieldConfig, SpellBlinkConfig, SpellPathStrike, SpellGrowCropsConfig } from "./effects/utility-effects";

export type {
  SpellProjectileConfig,
  SpellSelfHealConfig,
  SpellSelfRegenConfig,
  SpellAuraHealConfig,
  SpellSelfBuffConfig,
  SpellAuraBuffConfig,
  SpellAreaStrikeConfig,
  SpellChainStrikeConfig,
  SpellConeStrikeConfig,
  SpellZoneConfig,
  SpellSkyBarrageConfig,
  SpellFlowerFieldConfig,
  SpellBlinkConfig,
  SpellPathStrike,
  SpellGrowCropsConfig,
};

/**
 * What casting a spell does. Every effect kind is resolved by
 * `GameState/simulation/apply-cast-spell.ts`; the mana cost and cooldown
 * gate is shared by all of them.
 */
export type SpellEffect =
  | SpellProjectileConfig
  | SpellSelfHealConfig
  | SpellSelfRegenConfig
  | SpellFlowerFieldConfig
  | SpellSelfBuffConfig
  | SpellAuraBuffConfig
  | SpellAuraHealConfig
  | SpellAreaStrikeConfig
  | SpellChainStrikeConfig
  | SpellBlinkConfig
  | SpellGrowCropsConfig
  | SpellConeStrikeConfig
  | SpellZoneConfig
  | SpellSkyBarrageConfig;

export type SpellEffectKind = SpellEffect["kind"];
