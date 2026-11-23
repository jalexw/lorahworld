// spell-power-wiki-stats.ts
//
// The one number a spell is about on the wiki — its damage, its healing,
// the effects it lays or what else it does — what that power is (which
// decides how its stat and training read), and the short badge naming what
// the spell does. Shared by the spells page and the items page's foci.

import type {
  ProjectileImpact,
  SpellDefinition,
  SpellEffect,
} from "@lorahworld/common/Combat";
import { formatNumber, formatSeconds } from "./stat-formatting";
import { describeStatusEffectGrants } from "./status-effect-wiki-stats";

/**
 * What a spell's power scales, which decides how its stat and skills read:
 * damage or healing (grown by the governing stat), the effects it lays
 * (stretched by it), or nothing at all (a flower field).
 */
export type SpellPowerKind = "damage" | "healing" | "effects" | "none";

function getImpactPowerKind(impact: ProjectileImpact): SpellPowerKind {
  return impact.kind === "damage" ? "damage" : impact.kind === "heal" ? "healing" : "effects";
}

export function getSpellPowerKind(effect: SpellEffect): SpellPowerKind {
  switch (effect.kind) {
    case "projectile":
    case "sky_barrage":
      return getImpactPowerKind(effect.impact);
    case "area_strike":
    case "chain_strike":
    case "cone_strike":
      return "damage";
    case "zone":
      return effect.heal && !effect.damage ? "healing" : "damage";
    case "blink":
      return effect.strike ? "damage" : "none";
    case "self_heal":
    case "self_regen":
    case "aura_heal":
      return "healing";
    case "self_buff":
    case "aura_buff":
      return "effects";
    case "flower_field":
    case "grow_crops":
      return "none";
  }
}

/** A projectile's hit: its damage or healing (scaled), or the effects it lays. */
function describeImpactPower(
  impact: ProjectileImpact,
  amount: (value: number) => string,
): { label: string; value: string } {
  return impact.kind === "buff"
    ? { label: "Effects on hit", value: describeStatusEffectGrants(impact.effects) }
    : {
        label: impact.kind === "heal" ? "Healing on hit" : "Damage on hit",
        value: amount(impact.amount),
      };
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
    case "sky_barrage":
      return describeImpactPower(effect.impact, amount);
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
    case "cone_strike":
      return { label: "Damage per mob", value: amount(effect.damage) };
    case "chain_strike":
      return { label: "Damage to the first mob", value: amount(effect.damage) };
    case "zone":
      return effect.damage
        ? { label: "Damage per pulse", value: amount(effect.damage) }
        : effect.heal
          ? { label: "Healing per pulse, each", value: amount(effect.heal) }
          : { label: "Effects per pulse", value: describeStatusEffectGrants(effect.effects ?? []) };
    case "blink":
      return effect.strike
        ? { label: "Damage per mob", value: amount(effect.strike.damage) }
        : { label: "Distance", value: `Up to ${formatNumber(effect.distance)} blocks` };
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
    case "cone_strike":
      return "Strikes in a cone";
    case "zone":
      return effect.heal && !effect.damage ? "Healing zone" : "Damaging zone";
    case "sky_barrage":
      return "Rains from the sky";
    case "blink":
      return effect.strike ? "Teleport, striking its path" : "Teleport";
    case "grow_crops":
      return "Grows crops";
  }
}
