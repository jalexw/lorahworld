// spell-modifiers.ts
//
// What a caster's skills do to a spell: the passive skills of the spell's
// own school (`sumSkillModifiers(skills, spell.skill_tree_id)` — the fire
// tree's "spell damage" never reaches a waterball) as the multipliers the
// cast applies. Read by the server's cast and by the client's local mana
// and cooldown gates, so both agree.

import {
  sumSkillModifiers,
  type PlayerSkills,
  type SkillModifierTotals,
} from "@/SkillTrees";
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
  /** Scales the cooldown a cast starts. */
  cooldown_multiplier: number;
}

export const NEUTRAL_SPELL_MODIFIERS: Readonly<ISpellModifiers> = {
  damage_multiplier: 1,
  healing_multiplier: 1,
  mana_cost_multiplier: 1,
  cooldown_multiplier: 1,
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
  };
}

/** What a caster's skills in the spell's school do to it. */
export function resolveSpellModifiers(
  skills: PlayerSkills | null | undefined,
  spell: Pick<SpellDefinition, "skill_tree_id">,
): ISpellModifiers {
  return spellModifiersFromTotals(sumSkillModifiers(skills, spell.skill_tree_id));
}

/** The mana one cast costs this caster. */
export function getSpellManaCost(
  spell: SpellDefinition,
  skills: PlayerSkills | null | undefined,
): number {
  return spell.mana_cost * resolveSpellModifiers(skills, spell).mana_cost_multiplier;
}

/** The cooldown one cast starts for this caster. */
export function getSpellCooldownSeconds(
  spell: SpellDefinition,
  skills: PlayerSkills | null | undefined,
): number {
  return (
    spell.cooldown_seconds * resolveSpellModifiers(skills, spell).cooldown_multiplier
  );
}
