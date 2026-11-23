// Spell.ts
//
// The spell registry: the types live in `spells/SpellDefinition.ts`, the
// spells one file per school under `spells/`, assembled here.

import type {
  SpellDefinition,
  SpellProjectileConfig,
} from "./spells/SpellDefinition";
import { spellIds, type SpellId } from "./spells/SpellId";
import { FIRE_SPELLS } from "./spells/fire-spells";
import { WATER_SPELLS } from "./spells/water-spells";
import { WIND_SPELLS } from "./spells/wind-spells";
import { EARTH_SPELLS } from "./spells/earth-spells";
import { LIFE_SPELLS } from "./spells/life-spells";
import { ARCANE_SPELLS } from "./spells/arcane-spells";
import { FROST_SPELLS } from "./spells/frost-spells";
import { ENCHANTMENT_SPELLS } from "./spells/enchantment-spells";

export { spellIds, isSpellId } from "./spells/SpellId";
export type { SpellId } from "./spells/SpellId";
export type {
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
} from "./spells/SpellDefinition";
export {
  FIRE_SPELLS,
  WATER_SPELLS,
  WIND_SPELLS,
  EARTH_SPELLS,
  LIFE_SPELLS,
  ARCANE_SPELLS,
  FROST_SPELLS,
  ENCHANTMENT_SPELLS,
};

export const SPELLS: Record<SpellId, SpellDefinition> = {
  ...FIRE_SPELLS,
  ...WATER_SPELLS,
  ...WIND_SPELLS,
  ...EARTH_SPELLS,
  ...LIFE_SPELLS,
  ...ARCANE_SPELLS,
  ...FROST_SPELLS,
  ...ENCHANTMENT_SPELLS,
};

export function getSpellDefinition(spell_id: SpellId): SpellDefinition {
  const definition: SpellDefinition | undefined = SPELLS[spell_id];
  if (!definition) {
    throw new Error(`Unknown spell: '${String(spell_id)}'`);
  }
  return definition;
}

export function listSpellDefinitions(): readonly SpellDefinition[] {
  return spellIds.map((spell_id) => getSpellDefinition(spell_id));
}

/**
 * The projectile a spell launches, or `null` for spells that work some other
 * way (a self-heal). A convenience for callers — the wiki, tests — that only
 * care about projectile spells.
 */
export function getSpellProjectile(
  spell: SpellDefinition,
): SpellProjectileConfig | null {
  return spell.effect.kind === "projectile" ? spell.effect : null;
}

/** How many projectiles one cast of a projectile spell looses (at least one). */
export function getSpellProjectileCount(projectile: SpellProjectileConfig): number {
  return Math.max(1, Math.floor(projectile.count ?? 1));
}
