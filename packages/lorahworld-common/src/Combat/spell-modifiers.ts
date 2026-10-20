// spell-modifiers.ts
//
// What a caster's skills — and the focus they cast through — do to a
// spell: the passive skills of the spell's own school
// (`sumSkillModifiers(skills, spell.skill_tree_id)` — the fire tree's
// "spell damage" never reaches a waterball) as the multipliers the cast
// applies, then the focus's form (a wand casts quicker but softer; see
// `Inventory/item-spell-focus.ts`). Read by the server's cast and by the
// client's local mana and cooldown gates, so both agree.

import {
  sumSkillModifiers,
  type PlayerSkills,
  type SkillModifierTotals,
} from "@/SkillTrees";
import type { IItemSpellFocus } from "@/Inventory/item-spell-focus";
import type { SpellDefinition } from "./spells/SpellDefinition";

/** However many mana skills stack, a spell never costs less than this share. */
export const MIN_SPELL_MANA_COST_MULTIPLIER = 0.4 as const satisfies number;

/** However many cooldown skills stack, a spell never recasts faster than this share. */
export const MIN_SPELL_COOLDOWN_MULTIPLIER = 0.5 as const satisfies number;

export interface ISpellModifiers {
  /** Scales a damaging spell's damage. */
  damage_multiplier: number;
  /** Scales a healing spell's healing. */
  healing_multiplier: number;
  /** Scales the mana a cast costs. */
  mana_cost_multiplier: number;
  /** Scales the cooldown (and the recast) a cast starts. */
  cooldown_multiplier: number;
  /** Scales how long the status effects a cast lays last. */
  duration_multiplier: number;
}

export const NEUTRAL_SPELL_MODIFIERS: Readonly<ISpellModifiers> = {
  damage_multiplier: 1,
  healing_multiplier: 1,
  mana_cost_multiplier: 1,
  cooldown_multiplier: 1,
  duration_multiplier: 1,
};

/** Turn a school's modifier totals into the spell multipliers, clamped. */
export function spellModifiersFromTotals(totals: SkillModifierTotals): ISpellModifiers {
  return {
    damage_multiplier: 1 + Math.max(0, totals.spell_damage),
    healing_multiplier: 1 + Math.max(0, totals.spell_healing),
    mana_cost_multiplier: Math.max(
      MIN_SPELL_MANA_COST_MULTIPLIER,
      1 - totals.spell_mana_cost,
    ),
    cooldown_multiplier: Math.max(
      MIN_SPELL_COOLDOWN_MULTIPLIER,
      1 - totals.spell_cooldown,
    ),
    duration_multiplier: 1 + Math.max(0, totals.spell_duration),
  };
}

/** The modifiers with a focus's form applied on top. */
export function applySpellFocus(
  modifiers: ISpellModifiers,
  focus: IItemSpellFocus | null | undefined,
): ISpellModifiers {
  if (!focus) {
    return modifiers;
  }
  return {
    damage_multiplier: modifiers.damage_multiplier * focus.power_multiplier,
    healing_multiplier: modifiers.healing_multiplier * focus.power_multiplier,
    mana_cost_multiplier: modifiers.mana_cost_multiplier * focus.mana_cost_multiplier,
    cooldown_multiplier: modifiers.cooldown_multiplier * focus.cooldown_multiplier,
    duration_multiplier: modifiers.duration_multiplier,
  };
}

/** What a caster's skills in the spell's school, and their focus, do to it. */
export function resolveSpellModifiers(
  skills: PlayerSkills | null | undefined,
  spell: Pick<SpellDefinition, "skill_tree_id">,
  focus?: IItemSpellFocus | null,
): ISpellModifiers {
  return applySpellFocus(
    spellModifiersFromTotals(sumSkillModifiers(skills, spell.skill_tree_id)),
    focus,
  );
}

/** The mana one cast costs this caster through this focus. */
export function getSpellManaCost(
  spell: SpellDefinition,
  skills: PlayerSkills | null | undefined,
  focus?: IItemSpellFocus | null,
): number {
  return spell.mana_cost * resolveSpellModifiers(skills, spell, focus).mana_cost_multiplier;
}

/** The shared cooldown one cast starts for this caster through this focus. */
export function getSpellCooldownSeconds(
  spell: SpellDefinition,
  skills: PlayerSkills | null | undefined,
  focus?: IItemSpellFocus | null,
): number {
  return (
    spell.cooldown_seconds * resolveSpellModifiers(skills, spell, focus).cooldown_multiplier
  );
}

/**
 * How long before this spell itself can be cast again, for a spell with a
 * recast (0 for one without: only the shared cooldown applies).
 */
export function getSpellRecastSeconds(
  spell: SpellDefinition,
  skills: PlayerSkills | null | undefined,
  focus?: IItemSpellFocus | null,
): number {
  if (!(spell.recast_seconds && spell.recast_seconds > 0)) {
    return 0;
  }
  return spell.recast_seconds * resolveSpellModifiers(skills, spell, focus).cooldown_multiplier;
}
