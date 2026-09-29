// botany.ts
//
// The gardener's tree: trained by harvesting — each ripe crop brought in
// and each full bee hive emptied earns its farm block's experience (see
// `@/Farming`) — and all passive: more grain, more honey, more seeds saved
// and a chance at a double harvest. Its modifiers are character-wide
// (`Farming/harvest-modifiers.ts`), read wherever a harvest is rolled —
// a right-click harvest or breaking a ripe crop or a full hive.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const BOTANY_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "botany",
  display_name: "Botany",
  category: "gathering",
  description:
    "The gardener's craft: bring in more grain, more honey and more seed from every harvest.",
  training: "harvesting",
  experience_source:
    "Farm: every ripe crop harvested and every full bee hive emptied earns experience — a hive more than a crop.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The botany skills, keyed by id (each names this tree). */
export const BOTANY_SKILLS = {
  green_thumb: {
    skill_id: "green_thumb",
    tree_id: "botany",
    kind: "passive",
    display_name: "Green Thumb",
    description: "Your crop harvests yield 20% more grain per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "crop_yield", per_rank: 0.2 },
  },
  beekeeper: {
    skill_id: "beekeeper",
    tree_id: "botany",
    kind: "passive",
    display_name: "Beekeeper",
    description: "Full bee hives give you 25% more honey per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "honey_yield", per_rank: 0.25 },
  },
  seed_saver: {
    skill_id: "seed_saver",
    tree_id: "botany",
    kind: "passive",
    display_name: "Seed Saver",
    description: "Your crop harvests save 50% more seeds per rank.",
    max_rank: 2,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "green_thumb", rank: 1 }],
    effect: { modifier: "seed_yield", per_rank: 0.5 },
  },
  bountiful_harvest: {
    skill_id: "bountiful_harvest",
    tree_id: "botany",
    kind: "passive",
    display_name: "Bountiful Harvest",
    description: "Each harvest has a 10% chance per rank to yield its grain or honey twice over.",
    max_rank: 2,
    tier: 2,
    column: 1,
    requires: [],
    effect: { modifier: "double_harvest_chance", per_rank: 0.1 },
  },
  apiarist: {
    skill_id: "apiarist",
    tree_id: "botany",
    kind: "passive",
    display_name: "Apiarist",
    description: "Full bee hives give you another 25% more honey per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "beekeeper", rank: 1 }],
    effect: { modifier: "honey_yield", per_rank: 0.25 },
  },
  harvest_moon: {
    skill_id: "harvest_moon",
    tree_id: "botany",
    kind: "passive",
    display_name: "Harvest Moon",
    description: "Every harvest has another 15% chance to yield twice over.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "bountiful_harvest", rank: 1 }],
    effect: { modifier: "double_harvest_chance", per_rank: 0.15 },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
