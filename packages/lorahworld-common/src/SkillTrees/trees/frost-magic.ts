// frost-magic.ts
//
// The frost school: trained by wounding mobs with frost spells, spent on
// passives that tune them and on the spells a frost wand can be taught —
// the heavy ice lance, the glacial prison that holds a foe fast, and the
// blizzard only its grimoire teaches. Every frost spell slows what it
// strikes (the `chilled` status effect) or holds it (`bound`).

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const FROST_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "frost_magic",
  display_name: "Frost Magic",
  category: "magic",
  description:
    "The frost school: colder ice for less mana, foes slowed and frozen fast, and the spells a frost wand can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with frost spells: every point of damage is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The frost magic skills, keyed by id (each names this tree). */
export const FROST_MAGIC_SKILLS = {
  bitter_cold: {
    skill_id: "bitter_cold",
    tree_id: "frost_magic",
    kind: "passive",
    display_name: "Bitter Cold",
    description: "Your frost spells deal 8% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_damage", per_rank: 0.08 },
  },
  frozen_focus: {
    skill_id: "frozen_focus",
    tree_id: "frost_magic",
    kind: "passive",
    display_name: "Frozen Focus",
    description: "Your frost spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  ice_lance: {
    skill_id: "ice_lance",
    tree_id: "frost_magic",
    kind: "ability",
    display_name: "Ice Lance",
    description:
      "A spell for your frost wand: a great slow spear of ice, the hardest blow frost can strike.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "bitter_cold", rank: 1 }],
    ability: { kind: "spell", spell_id: "ice_lance" },
  },
  lingering_frost: {
    skill_id: "lingering_frost",
    tree_id: "frost_magic",
    kind: "passive",
    display_name: "Lingering Frost",
    description: "The chill and the ice your frost spells leave last 15% longer per rank.",
    max_rank: 2,
    tier: 2,
    column: 1,
    requires: [],
    effect: { modifier: "spell_duration", per_rank: 0.15 },
  },
  winters_patience: {
    skill_id: "winters_patience",
    tree_id: "frost_magic",
    kind: "passive",
    display_name: "Winter's Patience",
    description: "Your frost spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "frozen_focus", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  glacial_prison: {
    skill_id: "glacial_prison",
    tree_id: "frost_magic",
    kind: "ability",
    display_name: "Glacial Prison",
    description:
      "A spell for your frost wand: a shard that freezes whatever it strikes solid, holding it fast.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "ice_lance", rank: 1 }],
    ability: { kind: "spell", spell_id: "glacial_prison" },
  },
  blizzard: {
    skill_id: "blizzard",
    tree_id: "frost_magic",
    kind: "ability",
    display_name: "Blizzard",
    description:
      "A spell for your frost wand, learned only from the Grimoire of the Blizzard: a storm of ice where you aim that freezes everything in it nearly still.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "glacial_prison", rank: 1 }],
    ability: { kind: "spell", spell_id: "blizzard" },
    grimoire: "grimoire_blizzard",
  },
  hailstorm: {
    skill_id: "hailstorm",
    tree_id: "frost_magic",
    kind: "ability",
    display_name: "Hailstorm",
    description:
      "A spell for your frost wand: hail hammering down where you aim, numbing everything it strikes.",
    max_rank: 1,
    tier: 3,
    column: 2,
    requires: [{ skill_id: "winters_patience", rank: 1 }],
    ability: { kind: "spell", spell_id: "hailstorm" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
