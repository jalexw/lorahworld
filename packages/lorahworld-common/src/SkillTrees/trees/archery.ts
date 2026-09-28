// archery.ts
//
// The archery tree: trained by wounding mobs with arrows (see
// `skill-experience.ts`), spent on skills that tune the bow — a quicker
// draw, harder and faster arrows, arrows that drop less, arrows kept, and
// the volley at the top. Every number is a modifier the archery code reads
// (`Archery/archery-modifiers.ts`), so retuning a skill is an edit here.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const ARCHERY_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "archery",
  display_name: "Archery",
  category: "combat",
  description:
    "The bow and the arrow: draw quicker, loose harder and farther, waste fewer arrows, and fill the air with them.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with arrows: every point of damage an arrow deals is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The archery skills, keyed by id (each names this tree). */
export const ARCHERY_SKILLS = {
  steady_draw: {
    skill_id: "steady_draw",
    tree_id: "archery",
    kind: "passive",
    display_name: "Steady Draw",
    description: "Draw your bow 10% faster per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "bow_draw_speed", per_rank: 0.1 },
  },
  honed_arrowheads: {
    skill_id: "honed_arrowheads",
    tree_id: "archery",
    kind: "passive",
    display_name: "Honed Arrowheads",
    description: "Your arrows deal 10% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "arrow_damage", per_rank: 0.1 },
  },
  far_shot: {
    skill_id: "far_shot",
    tree_id: "archery",
    kind: "passive",
    display_name: "Far Shot",
    description:
      "Your arrows leave the string 15% faster per rank, flying flatter and farther.",
    max_rank: 2,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "steady_draw", rank: 1 }],
    effect: { modifier: "arrow_speed", per_rank: 0.15 },
  },
  fletchers_thrift: {
    skill_id: "fletchers_thrift",
    tree_id: "archery",
    kind: "passive",
    display_name: "Fletcher's Thrift",
    description:
      "A 20% chance per rank that a loosed arrow is not used up.",
    max_rank: 2,
    tier: 2,
    column: 1,
    requires: [],
    effect: { modifier: "arrow_save_chance", per_rank: 0.2 },
  },
  deadeye: {
    skill_id: "deadeye",
    tree_id: "archery",
    kind: "passive",
    display_name: "Deadeye",
    description:
      "Arrows loosed at full draw deal 20% more damage per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "honed_arrowheads", rank: 1 }],
    effect: { modifier: "full_draw_damage", per_rank: 0.2 },
  },
  sharpshooter: {
    skill_id: "sharpshooter",
    tree_id: "archery",
    kind: "passive",
    display_name: "Sharpshooter",
    description:
      "Gravity pulls your arrows down 25% less per rank, so they hold their line.",
    max_rank: 2,
    tier: 3,
    column: 0,
    requires: [{ skill_id: "far_shot", rank: 1 }],
    effect: { modifier: "arrow_drop_reduction", per_rank: 0.25 },
  },
  volley: {
    skill_id: "volley",
    tree_id: "archery",
    kind: "passive",
    display_name: "Volley",
    description:
      "A shot loosed at full draw sends two more arrows fanned out beside it, for the price of one.",
    max_rank: 1,
    tier: 3,
    column: 2,
    requires: [{ skill_id: "deadeye", rank: 1 }],
    effect: { modifier: "volley_arrows", per_rank: 2 },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;

export type ArcherySkillId = keyof typeof ARCHERY_SKILLS;
