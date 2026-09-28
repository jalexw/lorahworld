// fire-magic.ts
//
// The fire school: trained by wounding mobs with fire spells, spent on
// passives that tune every fire spell (`Combat/spell-modifiers.ts` reads
// this tree's totals, so they never touch another school's spells) and on
// the spells a fire staff can be taught — bound to the staff and switched
// between beside its own fireball (see `@/ItemAbilities`). Every school
// tree has the same shape: damage and mana on the first row, a spell and a
// cooldown on the second, the school's great spell on the third.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const FIRE_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "fire_magic",
  display_name: "Fire Magic",
  category: "magic",
  description:
    "The fire school: hotter flames for less mana, and the spells a fire staff can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with fire spells: every point of damage is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6],
  column_count: 3,
};

/** The fire magic skills, keyed by id (each names this tree). */
export const FIRE_MAGIC_SKILLS = {
  kindling: {
    skill_id: "kindling",
    tree_id: "fire_magic",
    kind: "passive",
    display_name: "Kindling",
    description: "Your fire spells deal 8% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_damage", per_rank: 0.08 },
  },
  smoldering_focus: {
    skill_id: "smoldering_focus",
    tree_id: "fire_magic",
    kind: "passive",
    display_name: "Smoldering Focus",
    description: "Your fire spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  ember_volley: {
    skill_id: "ember_volley",
    tree_id: "fire_magic",
    kind: "ability",
    display_name: "Ember Volley",
    description:
      "A spell for your fire staff: three embers flung in a fan, each a little weaker than a fireball.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "kindling", rank: 1 }],
    ability: { kind: "spell", spell_id: "ember_volley" },
  },
  quickfire: {
    skill_id: "quickfire",
    tree_id: "fire_magic",
    kind: "passive",
    display_name: "Quickfire",
    description: "Your fire spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "smoldering_focus", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  meteor: {
    skill_id: "meteor",
    tree_id: "fire_magic",
    kind: "ability",
    display_name: "Meteor",
    description:
      "A spell for your fire staff: a great slow ball of flame that hits harder than anything else fire can throw.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "ember_volley", rank: 1 }],
    ability: { kind: "spell", spell_id: "meteor" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
