// swordsmanship.ts
//
// The sword's tree: trained by wounding mobs with a sword's strikes (see
// `skill-experience.ts`), spent on passives that tune every sword strike
// (`Combat/melee-modifiers.ts` reads this tree's totals) and on the
// techniques — thrust, crushing blow, whirlwind — a swordsman binds to
// their blade and switches between (see `@/ItemAbilities`).

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const SWORDSMANSHIP_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "swordsmanship",
  display_name: "Swordsmanship",
  category: "combat",
  description:
    "The blade: strike harder, recover quicker, reach farther, and learn the techniques a sword can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with a sword: every point of damage a strike deals is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The swordsmanship skills, keyed by id (each names this tree). */
export const SWORDSMANSHIP_SKILLS = {
  honed_edge: {
    skill_id: "honed_edge",
    tree_id: "swordsmanship",
    kind: "passive",
    display_name: "Honed Edge",
    description: "Your sword strikes deal 10% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "melee_damage", per_rank: 0.1 },
  },
  swift_blade: {
    skill_id: "swift_blade",
    tree_id: "swordsmanship",
    kind: "passive",
    display_name: "Swift Blade",
    description: "Your sword is ready to strike again 8% sooner per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "melee_cooldown", per_rank: 0.08 },
  },
  thrust: {
    skill_id: "thrust",
    tree_id: "swordsmanship",
    kind: "ability",
    display_name: "Thrust",
    description:
      "A technique for your sword: a lunge of the point that reaches far past a slash and hits harder, but only straight ahead.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "honed_edge", rank: 1 }],
    ability: { kind: "melee_strike", strike_id: "thrust" },
  },
  crushing_blow: {
    skill_id: "crushing_blow",
    tree_id: "swordsmanship",
    kind: "ability",
    display_name: "Crushing Blow",
    description:
      "A technique for your sword: a slow two-handed chop that lands more than twice as hard as a slash.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "melee_strike", strike_id: "crushing_blow" },
  },
  footwork: {
    skill_id: "footwork",
    tree_id: "swordsmanship",
    kind: "passive",
    display_name: "Footwork",
    description: "Your sword strikes reach 10% farther per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "swift_blade", rank: 1 }],
    effect: { modifier: "melee_reach", per_rank: 0.1 },
  },
  whirlwind: {
    skill_id: "whirlwind",
    tree_id: "swordsmanship",
    kind: "ability",
    display_name: "Whirlwind",
    description:
      "A technique for your sword: spin with the blade out and strike everything around you at once.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "crushing_blow", rank: 1 }],
    ability: { kind: "melee_strike", strike_id: "whirlwind" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
