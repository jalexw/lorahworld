// axemanship.ts
//
// The battleaxe's tree: trained by wounding mobs with a battleaxe's
// strikes (see `skill-experience.ts`), spent on passives that tune every
// axe strike (`Combat/melee-modifiers.ts` reads this tree's totals) and on
// the techniques — reaping sweep, sunder, earthshaker — an axeman binds to
// their axe and switches between (see `@/ItemAbilities`). Laid out like
// swordsmanship: damage and cooldown on row 1, a technique, the axe's
// signature blow and reach on row 2, the great technique on row 3.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const AXEMANSHIP_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "axemanship",
  display_name: "Axemanship",
  category: "combat",
  description:
    "The battleaxe: hit harder, come round quicker, reach farther, and learn the techniques an axe can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with a battleaxe: every point of damage a strike deals is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The axemanship skills, keyed by id (each names this tree). */
export const AXEMANSHIP_SKILLS = {
  heavy_head: {
    skill_id: "heavy_head",
    tree_id: "axemanship",
    kind: "passive",
    display_name: "Heavy Head",
    description: "Your axe strikes deal 12% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "melee_damage", per_rank: 0.12 },
  },
  practiced_swing: {
    skill_id: "practiced_swing",
    tree_id: "axemanship",
    kind: "passive",
    display_name: "Practiced Swing",
    description: "Your axe is ready to strike again 8% sooner per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "melee_cooldown", per_rank: 0.08 },
  },
  reaping_sweep: {
    skill_id: "reaping_sweep",
    tree_id: "axemanship",
    kind: "ability",
    display_name: "Reaping Sweep",
    description:
      "A technique for your battleaxe: a long, flat swing that reaps everything in a half circle in front of you.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "heavy_head", rank: 1 }],
    ability: { kind: "melee_strike", strike_id: "reaping_sweep" },
  },
  sunder: {
    skill_id: "sunder",
    tree_id: "axemanship",
    kind: "ability",
    display_name: "Sunder",
    description:
      "A technique for your battleaxe: raise it high overhead and bring it down with all your weight — the hardest single blow of any weapon.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "melee_strike", strike_id: "sunder" },
  },
  long_haft: {
    skill_id: "long_haft",
    tree_id: "axemanship",
    kind: "passive",
    display_name: "Long Haft",
    description: "Your axe strikes reach 10% farther per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "practiced_swing", rank: 1 }],
    effect: { modifier: "melee_reach", per_rank: 0.1 },
  },
  earthshaker: {
    skill_id: "earthshaker",
    tree_id: "axemanship",
    kind: "ability",
    display_name: "Earthshaker",
    description:
      "A technique for your battleaxe: leap and drive it into the ground, wounding everything around you at once.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "sunder", rank: 1 }],
    ability: { kind: "melee_strike", strike_id: "earthshaker" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
