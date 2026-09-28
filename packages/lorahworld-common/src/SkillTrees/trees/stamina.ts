// stamina.ts
//
// The body's tree: trained by sprinting (see `skill-experience.ts`), and
// all passive — a bigger sprint pool, more health, more from food, less
// from every hit. Its modifiers are character-wide
// (`PlayerStats/body-modifiers.ts`).

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const STAMINA_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "stamina",
  display_name: "Stamina",
  category: "body",
  description:
    "The body itself: sprint longer, stand up to more, and get more out of every meal.",
  training: "sprinting",
  experience_source:
    "Sprint: every second spent sprinting is two points of experience.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The stamina skills, keyed by id (each names this tree). */
export const STAMINA_SKILLS = {
  endurance: {
    skill_id: "endurance",
    tree_id: "stamina",
    kind: "passive",
    display_name: "Endurance",
    description: "Your sprint stamina pool is 10% larger per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "sprint_stamina", per_rank: 0.1 },
  },
  vigor: {
    skill_id: "vigor",
    tree_id: "stamina",
    kind: "passive",
    display_name: "Vigor",
    description: "Your maximum health rises 5% per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "max_health", per_rank: 0.05 },
  },
  marathoner: {
    skill_id: "marathoner",
    tree_id: "stamina",
    kind: "passive",
    display_name: "Marathoner",
    description: "Your sprint stamina pool grows another 15% per rank.",
    max_rank: 2,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "endurance", rank: 1 }],
    effect: { modifier: "sprint_stamina", per_rank: 0.15 },
  },
  hearty_appetite: {
    skill_id: "hearty_appetite",
    tree_id: "stamina",
    kind: "passive",
    display_name: "Hearty Appetite",
    description: "Food heals you 25% more per rank.",
    max_rank: 2,
    tier: 2,
    column: 1,
    requires: [],
    effect: { modifier: "food_healing", per_rank: 0.25 },
  },
  hardy: {
    skill_id: "hardy",
    tree_id: "stamina",
    kind: "passive",
    display_name: "Hardy",
    description: "You take 5% less damage from every hit per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "vigor", rank: 1 }],
    effect: { modifier: "damage_reduction", per_rank: 0.05 },
  },
  unbreakable: {
    skill_id: "unbreakable",
    tree_id: "stamina",
    kind: "passive",
    display_name: "Unbreakable",
    description: "Your maximum health rises another 10%.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "hardy", rank: 1 }],
    effect: { modifier: "max_health", per_rank: 0.1 },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
