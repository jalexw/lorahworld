// body-modifiers.ts
//
// What a character's skills do to their body — the stamina tree's passives,
// though any tree may grant these character-wide modifiers
// (`sumSkillModifiers` over every tree). Applied on top of the stat block's
// scaling wherever the stat is: the sprint pool beside `scaleMaxStamina`,
// maximum health beside `scaleMaxHealth`, the damage a player takes after
// Defense, the healing food starts.

import { sumSkillModifiers, type PlayerSkills, type SkillModifierTotals } from "@/SkillTrees";

/** However many damage skills stack, a hit never shrinks below this share. */
export const MIN_DAMAGE_TAKEN_MULTIPLIER = 0.5 as const satisfies number;

export interface IBodyModifiers {
  /** Scales the sprint stamina pool. */
  sprint_stamina_multiplier: number;
  /** Scales maximum health. */
  max_health_multiplier: number;
  /** Scales the healing eaten food restores. */
  food_healing_multiplier: number;
  /** Scales every hit the character takes. */
  damage_taken_multiplier: number;
}

export const NEUTRAL_BODY_MODIFIERS: Readonly<IBodyModifiers> = {
  sprint_stamina_multiplier: 1,
  max_health_multiplier: 1,
  food_healing_multiplier: 1,
  damage_taken_multiplier: 1,
};

/** Turn modifier totals into the body multipliers, clamped. */
export function bodyModifiersFromTotals(totals: SkillModifierTotals): IBodyModifiers {
  return {
    sprint_stamina_multiplier: 1 + Math.max(0, totals.sprint_stamina),
    max_health_multiplier: 1 + Math.max(0, totals.max_health),
    food_healing_multiplier: 1 + Math.max(0, totals.food_healing),
    damage_taken_multiplier: Math.max(
      MIN_DAMAGE_TAKEN_MULTIPLIER,
      1 - totals.damage_reduction,
    ),
  };
}

/** What a character's learned skills do to their body. */
export function resolveBodyModifiers(
  skills: PlayerSkills | null | undefined,
): IBodyModifiers {
  return bodyModifiersFromTotals(sumSkillModifiers(skills));
}
