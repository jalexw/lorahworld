// alchemy.ts
//
// The brewer's tree: trained by brewing potions at an alchemy table — each
// potion recipe names the experience one brew earns (see `@/Crafting`,
// a recipe's `training`) — and all passive: stronger healing and mana
// draughts, longer-lasting elixirs and the chance to brew an extra potion.
// Its modifiers are character-wide (`Potions/alchemy-modifiers.ts`): the
// potency and duration ones are read when a potion is drunk (so a master
// alchemist's potions are only stronger in a master alchemist's hands),
// the extra potion one when a potion is brewed.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const ALCHEMY_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "alchemy",
  display_name: "Alchemy",
  category: "crafting",
  description:
    "The brewer's art: potions that heal and restore more, elixirs that last longer, and the knack of getting an extra flask out of every brew.",
  training: "brewing",
  experience_source:
    "Brew potions at an alchemy table: every potion brewed earns experience — the rarer the brew, the more.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The alchemy skills, keyed by id (each names this tree). */
export const ALCHEMY_SKILLS = {
  potent_brews: {
    skill_id: "potent_brews",
    tree_id: "alchemy",
    kind: "passive",
    display_name: "Potent Brews",
    description: "The potions you drink restore 15% more health and mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "potion_potency", per_rank: 0.15 },
  },
  lasting_tinctures: {
    skill_id: "lasting_tinctures",
    tree_id: "alchemy",
    kind: "passive",
    display_name: "Lasting Tinctures",
    description: "The effects of the potions you drink last 15% longer per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "potion_duration", per_rank: 0.15 },
  },
  concentrated_draughts: {
    skill_id: "concentrated_draughts",
    tree_id: "alchemy",
    kind: "passive",
    display_name: "Concentrated Draughts",
    description: "The potions you drink restore another 15% more health and mana per rank.",
    max_rank: 2,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "potent_brews", rank: 1 }],
    effect: { modifier: "potion_potency", per_rank: 0.15 },
  },
  bountiful_brewing: {
    skill_id: "bountiful_brewing",
    tree_id: "alchemy",
    kind: "passive",
    display_name: "Bountiful Brewing",
    description: "Every potion you brew has a 10% chance per rank to fill a second flask.",
    max_rank: 3,
    tier: 2,
    column: 1,
    requires: [],
    effect: { modifier: "extra_potion_chance", per_rank: 0.1 },
  },
  enduring_elixirs: {
    skill_id: "enduring_elixirs",
    tree_id: "alchemy",
    kind: "passive",
    display_name: "Enduring Elixirs",
    description: "The effects of the potions you drink last another 20% longer per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "lasting_tinctures", rank: 1 }],
    effect: { modifier: "potion_duration", per_rank: 0.2 },
  },
  philosophers_touch: {
    skill_id: "philosophers_touch",
    tree_id: "alchemy",
    kind: "passive",
    display_name: "Philosopher's Touch",
    description: "Every potion you brew has another 20% chance to fill a second flask.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "bountiful_brewing", rank: 1 }],
    effect: { modifier: "extra_potion_chance", per_rank: 0.2 },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
