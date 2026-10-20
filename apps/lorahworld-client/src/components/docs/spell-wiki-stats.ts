// spell-wiki-stats.ts
//
// What the wiki says about a spell, straight from the spell registry: its
// cost, cooldown and recast, the one number it is about (damage, healing,
// or the effects it lays), the stat that governs it and the tree it
// trains — then the rows its effect kind adds (`spell-effect-wiki-stats.ts`).

import {
  getSpellProjectile,
  type SpellDefinition,
  type SpellEffect,
  type SpellProjectileConfig,
} from "@lorahworld/common/Combat";
import {
  getSkillTreeDefinition,
  SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND,
} from "@lorahworld/common/SkillTrees";
import { getPlayerStatDefinition } from "@lorahworld/common/PlayerStats";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber, formatSeconds } from "./stat-formatting";
import { describeStatusEffectGrants } from "./status-effect-wiki-stats";
import { buildSpellEffectWikiStats, projectileRange } from "./spell-effect-wiki-stats";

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

/**
 * What a spell's power scales, which decides how its stat and skills read:
 * damage or healing (grown by the governing stat), the effects it lays
 * (stretched by it), or nothing at all (a flower field).
 */
export type SpellPowerKind = "damage" | "healing" | "effects" | "none";

export function getSpellPowerKind(effect: SpellEffect): SpellPowerKind {
  switch (effect.kind) {
    case "projectile":
      return effect.impact.kind === "damage"
        ? "damage"
        : effect.impact.kind === "heal"
          ? "healing"
          : "effects";
    case "area_strike":
    case "chain_strike":
      return "damage";
    case "self_heal":
    case "self_regen":
    case "aura_heal":
      return "healing";
    case "self_buff":
    case "aura_buff":
      return "effects";
    case "flower_field":
    case "blink":
    case "grow_crops":
      return "none";
  }
}

/**
 * The one number a spell is about — its damage, its healing or the effects
 * it lays — with a label saying which, so items and spells quote it the same
 * way. `power_multiplier` scales damage and healing (a wand's softer casts);
 * the effects a spell lays and the flowers it grows are not scaled by it.
 */
export function describeSpellPower(
  spell: SpellDefinition,
  power_multiplier: number = 1,
): { label: string; value: string } {
  const amount = (value: number): string => formatNumber(value * power_multiplier);
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile":
      return effect.impact.kind === "buff"
        ? { label: "Effects on hit", value: describeStatusEffectGrants(effect.impact.effects) }
        : {
            label: effect.impact.kind === "heal" ? "Healing on hit" : "Damage on hit",
            value: amount(effect.impact.amount),
          };
    case "self_heal":
      return { label: "Healing", value: amount(effect.heal_amount) };
    case "self_regen":
      return {
        label: "Healing over time",
        value: `${amount(effect.heal_amount)} over ${formatSeconds(effect.duration_seconds)}`,
      };
    case "flower_field":
      return { label: "Flowers per cast", value: `Up to ${effect.max_flowers}` };
    case "self_buff":
      return { label: "Effects", value: describeStatusEffectGrants(effect.effects) };
    case "aura_buff":
      return { label: "Effects on the party", value: describeStatusEffectGrants(effect.effects) };
    case "aura_heal":
      return {
        label: "Healing over time, each",
        value: `${amount(effect.heal_amount)} over ${formatSeconds(effect.duration_seconds)}`,
      };
    case "area_strike":
      return { label: "Damage per mob", value: amount(effect.damage) };
    case "chain_strike":
      return { label: "Damage to the first mob", value: amount(effect.damage) };
    case "blink":
      return { label: "Distance", value: `Up to ${formatNumber(effect.distance)} blocks` };
    case "grow_crops":
      return {
        label: "Growth per cast",
        value: `${effect.stages} stage${effect.stages === 1 ? "" : "s"}`,
      };
  }
}

/** Short label for what a spell does, for badges and hints. */
export function describeSpellEffect(spell: SpellDefinition): string {
  const { effect } = spell;
  switch (effect.kind) {
    case "projectile":
      return effect.impact.kind === "heal"
        ? "Healing projectile"
        : effect.impact.kind === "buff"
          ? "Buffing projectile"
          : "Damaging projectile";
    case "self_heal":
      return "Self-heal";
    case "self_regen":
      return "Healing over time";
    case "flower_field":
      return "Grows flowers";
    case "self_buff":
      return "Self-buff";
    case "aura_buff":
      return "Party buff";
    case "aura_heal":
      return "Party heal";
    case "area_strike":
      return effect.target === "aim" ? "Strikes where aimed" : "Strikes around the caster";
    case "chain_strike":
      return "Leaps from mob to mob";
    case "blink":
      return "Teleport";
    case "grow_crops":
      return "Grows crops";
  }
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
