// alchemy-modifiers.ts
//
// What a character's skills do to potions — the alchemy tree's passives,
// though any tree may grant these character-wide modifiers
// (`sumSkillModifiers` over every tree). The potency and duration are read
// when a potion is *drunk* (`resolvePotionDrink`), the extra potion chance
// when one is *brewed* (`GameState/simulation/apply-craft-item.ts`).

import { sumSkillModifiers } from "@/SkillTrees/skill-modifiers";
import type { PlayerSkills } from "@/SkillTrees/SkillTreeProgress";
import type { SkillModifierTotals } from "@/SkillTrees/skill-modifiers";

/** However many brewing skills stack, an extra potion stays short of certain. */
export const MAX_EXTRA_POTION_CHANCE = 0.9 as const satisfies number;

export interface IAlchemyModifiers {
  /** Scales the health and mana a potion restores (1 = as brewed). */
  potency_multiplier: number;
  /** Stretches how long a potion's status effects last (1 = as brewed). */
  duration_multiplier: number;
  /** Chance each brew fills a second flask. */
  extra_potion_chance: number;
}

export const NEUTRAL_ALCHEMY_MODIFIERS: Readonly<IAlchemyModifiers> = {
  potency_multiplier: 1,
  duration_multiplier: 1,
  extra_potion_chance: 0,
};

/** Turn modifier totals into the alchemy modifiers, clamped. */
export function alchemyModifiersFromTotals(totals: SkillModifierTotals): IAlchemyModifiers {
  return {
    potency_multiplier: 1 + Math.max(0, totals.potion_potency),
    duration_multiplier: 1 + Math.max(0, totals.potion_duration),
    extra_potion_chance: Math.min(
      MAX_EXTRA_POTION_CHANCE,
      Math.max(0, totals.extra_potion_chance),
    ),
  };
}

/** What a character's learned skills do to the potions they drink and brew. */
export function resolveAlchemyModifiers(
  skills: PlayerSkills | null | undefined,
): IAlchemyModifiers {
  return alchemyModifiersFromTotals(sumSkillModifiers(skills));
}
