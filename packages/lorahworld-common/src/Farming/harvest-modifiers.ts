// harvest-modifiers.ts
//
// What a character's skills do to a harvest — the botany tree's passives,
// though any tree may grant these character-wide modifiers
// (`sumSkillModifiers` over every tree). Read wherever a harvest is rolled
// (`harvest-yield.ts`), so a right-click harvest and breaking a ripe crop
// or a full hive both pay out the same.

import {
  sumSkillModifiers,
  type PlayerSkills,
  type SkillModifierId,
  type SkillModifierTotals,
} from "@/SkillTrees";
import type { HarvestYieldKind } from "./FarmBlockDefinition";

/** The skill modifier each kind of harvested stack is scaled by. */
export const HARVEST_YIELD_MODIFIERS: Readonly<Record<HarvestYieldKind, SkillModifierId>> = {
  crop: "crop_yield",
  honey: "honey_yield",
  seeds: "seed_yield",
};

/** The skill modifier behind a double harvest. */
export const DOUBLE_HARVEST_MODIFIER = "double_harvest_chance" as const satisfies SkillModifierId;

/** However many double-harvest skills stack, the chance stays below certainty. */
export const MAX_DOUBLE_HARVEST_CHANCE = 0.9 as const satisfies number;

export interface IHarvestModifiers {
  /** Scales each kind of harvested stack (1 = as rolled). */
  yield_multipliers: Record<HarvestYieldKind, number>;
  /** Chance the harvest's grain or honey comes twice over. */
  double_harvest_chance: number;
}

export const NEUTRAL_HARVEST_MODIFIERS: Readonly<IHarvestModifiers> = {
  yield_multipliers: { crop: 1, honey: 1, seeds: 1 },
  double_harvest_chance: 0,
};

/** Turn modifier totals into the harvest modifiers, clamped. */
export function harvestModifiersFromTotals(totals: SkillModifierTotals): IHarvestModifiers {
  const multiplier = (kind: HarvestYieldKind): number =>
    1 + Math.max(0, totals[HARVEST_YIELD_MODIFIERS[kind]]);
  return {
    yield_multipliers: {
      crop: multiplier("crop"),
      honey: multiplier("honey"),
      seeds: multiplier("seeds"),
    },
    double_harvest_chance: Math.min(
      MAX_DOUBLE_HARVEST_CHANCE,
      Math.max(0, totals[DOUBLE_HARVEST_MODIFIER]),
    ),
  };
}

/** What a character's learned skills do to their harvests. */
export function resolveHarvestModifiers(
  skills: PlayerSkills | null | undefined,
): IHarvestModifiers {
  return harvestModifiersFromTotals(sumSkillModifiers(skills));
}
