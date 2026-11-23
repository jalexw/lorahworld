// spell-wiki-stats.ts
//
// What the wiki says about a spell, straight from the spell registry: its
// cost, cooldown and recast, the one number it is about (damage, healing,
// or the effects it lays), the stat that governs it and the tree it
// trains — then the rows its effect kind adds (`spell-effect-wiki-stats.ts`).
// The power and the badge are `spell-power-wiki-stats.ts`.

import {
  getSpellProjectile,
  type SpellDefinition,
  type SpellProjectileConfig,
} from "@lorahworld/common/Combat";
import {
  getSkillTreeDefinition,
  SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND,
} from "@lorahworld/common/SkillTrees";
import { getPlayerStatDefinition } from "@lorahworld/common/PlayerStats";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber, formatSeconds } from "./stat-formatting";
import { buildSpellEffectWikiStats, projectileRange } from "./spell-effect-wiki-stats";
import {
  describeSpellPower,
  getSpellPowerKind,
  type SpellPowerKind,
} from "./spell-power-wiki-stats";

export {
  describeSpellEffect,
  describeSpellPower,
  getSpellPowerKind,
} from "./spell-power-wiki-stats";
export type { SpellPowerKind } from "./spell-power-wiki-stats";
export {
  findSkillTeachingSpell,
  findSpellGrimoire,
  itemWikiAnchorId,
  listItemTypesCastingSpell,
  spellWikiAnchorId,
} from "./spell-wiki-links";

/**
 * How far a spell's projectile can travel before it fizzles out. Zero for a
 * spell that launches no projectile.
 */
export function spellProjectileRange(spell: SpellDefinition): number {
  const projectile: SpellProjectileConfig | null = getSpellProjectile(spell);
  return projectile ? projectileRange(projectile) : 0;
}

const POWER_HINTS: Record<SpellPowerKind, (stat: string) => string> = {
  damage: (stat) => `With ${stat} at its base value`,
  healing: (stat) => `With ${stat} at its base value`,
  effects: (stat) => `Before the caster's skills and ${stat} stretch how long they last`,
  none: () => "Fewer where the open grass within reach runs out",
};

const GOVERNING_HINTS: Record<SpellPowerKind, string> = {
  damage: "The caster's stat that scales the damage (and stretches any effect it lays)",
  healing: "The caster's stat that scales the healing",
  effects: "The caster's stat that stretches how long its effects last",
  none: "Its school's stat; the field grows the same for every caster",
};

const TRAINING_HINTS: Record<SpellPowerKind, string> = {
  damage: "Every point of damage it deals a mob is experience",
  healing: "Every point it restores to a player is experience",
  effects: `${formatNumber(SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND)} experience per second of effect it lays on a player`,
  none: "It wounds and heals no one, so it earns nothing",
};

/** The stats the wiki shows for a spell. */
export function buildSpellWikiStats(spell: SpellDefinition): WikiStat[] {
  const governingStat: string = getPlayerStatDefinition(spell.governing_stat).display_name;
  const power = describeSpellPower(spell);
  const kind: SpellPowerKind = getSpellPowerKind(spell.effect);
  return [
    { label: "Mana cost", value: String(spell.mana_cost) },
    {
      label: "Cooldown",
      value: formatSeconds(spell.cooldown_seconds),
      hint: "Shared by every spell: none can be cast until it runs out",
    },
    ...(spell.recast_seconds
      ? [
          {
            label: "Recast",
            value: formatSeconds(spell.recast_seconds),
            hint: "This spell alone waits this long before it can be cast again; other spells only wait out the cooldown",
          },
        ]
      : []),
    { label: power.label, value: power.value, hint: POWER_HINTS[kind](governingStat) },
    { label: "Governed by", value: governingStat, hint: GOVERNING_HINTS[kind] },
    {
      label: "Trains",
      value: getSkillTreeDefinition(spell.skill_tree_id).display_name,
      hint: `${TRAINING_HINTS[kind]}; the school's passive skills also tune it`,
    },
    ...buildSpellEffectWikiStats(spell),
  ];
}
