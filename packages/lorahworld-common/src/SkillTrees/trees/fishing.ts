// fishing.ts
//
// The angler's tree: trained by fishing — every catch landed earns its
// catch's experience (see `@/Fishing`), the rarer the more — and all
// passive: fish bite sooner, stay on the hook longer, luck brings up rarer
// fish and sunken treasure, and now and then a fish comes with a second.
// Its modifiers are character-wide (`Fishing/fishing-modifiers.ts`), read
// where a cast rolls its bites and a reel rolls its catch.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const FISHING_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "fishing",
  display_name: "Fishing",
  category: "gathering",
  description:
    "The angler's patience: fish bite sooner and stay on the hook longer, and a lucky line brings up rarer fish and sunken treasure.",
  training: "fishing",
  experience_source:
    "Fish: every catch reeled in earns experience — a rare fish or a sunken treasure far more than a common fish.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The fishing skills, keyed by id (each names this tree). */
export const FISHING_SKILLS = {
  patient_angler: {
    skill_id: "patient_angler",
    tree_id: "fishing",
    kind: "passive",
    display_name: "Patient Angler",
    description: "Fish bite 10% sooner per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "fishing_bite_wait", per_rank: 0.1 },
  },
  quick_reflexes: {
    skill_id: "quick_reflexes",
    tree_id: "fishing",
    kind: "passive",
    display_name: "Quick Reflexes",
    description: "A biting fish stays on the hook 25% longer per rank.",
    max_rank: 2,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "fishing_bite_window", per_rank: 0.25 },
  },
  lucky_lure: {
    skill_id: "lucky_lure",
    tree_id: "fishing",
    kind: "passive",
    display_name: "Lucky Lure",
    description: "Rare fish and sunken treasure bite 25% more often per rank, and junk less.",
    max_rank: 3,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "patient_angler", rank: 1 }],
    effect: { modifier: "fishing_luck", per_rank: 0.25 },
  },
  bountiful_catch: {
    skill_id: "bountiful_catch",
    tree_id: "fishing",
    kind: "passive",
    display_name: "Bountiful Catch",
    description: "Each fish reeled in has a 10% chance per rank to come with a second.",
    max_rank: 2,
    tier: 2,
    column: 1,
    requires: [],
    effect: { modifier: "double_catch_chance", per_rank: 0.1 },
  },
  steady_line: {
    skill_id: "steady_line",
    tree_id: "fishing",
    kind: "passive",
    display_name: "Steady Line",
    description: "A biting fish stays on the hook another 25% longer per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "quick_reflexes", rank: 1 }],
    effect: { modifier: "fishing_bite_window", per_rank: 0.25 },
  },
  old_salt: {
    skill_id: "old_salt",
    tree_id: "fishing",
    kind: "passive",
    display_name: "Old Salt",
    description: "A lifetime by the water: rare fish and treasure bite another 50% more often.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "lucky_lure", rank: 1 }],
    effect: { modifier: "fishing_luck", per_rank: 0.5 },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
