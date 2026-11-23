// enchantment.ts
//
// The enchantment school — the support mage's art: magic woven into living
// things instead of hurled at them. Trained by laying its enchantments on
// players (half a point per second of effect, summed over everyone it
// reaches — so a party buff trains fastest), spent on passives that make
// its enchantments last longer and cost less, and on the spells an
// enchanter's wand can be taught: haste, clarity for a party's mana, the
// aegis that softens every blow they take, and the Wayfarer's Blessing
// only its grimoire teaches.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const ENCHANTMENT_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "enchantment",
  display_name: "Enchantment",
  category: "magic",
  description:
    "The support mage's art: longer-lasting enchantments for less mana, and the buffs an enchanter's wand can lay on you and your party.",
  training: "player_enchanting",
  experience_source:
    "Lay enchantments on players: every second of effect your spells lay on a player — yourself included — is half a point of experience, so buffing a whole party trains fastest.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The enchantment skills, keyed by id (each names this tree). */
export const ENCHANTMENT_SKILLS = {
  lasting_enchantments: {
    skill_id: "lasting_enchantments",
    tree_id: "enchantment",
    kind: "passive",
    display_name: "Lasting Enchantments",
    description: "Your enchantments last 15% longer per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_duration", per_rank: 0.15 },
  },
  haste: {
    skill_id: "haste",
    tree_id: "enchantment",
    kind: "ability",
    display_name: "Haste",
    description: "A spell for your enchanter's wand: fifteen seconds of quickened feet.",
    max_rank: 1,
    tier: 1,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "haste" },
  },
  efficient_weaving: {
    skill_id: "efficient_weaving",
    tree_id: "enchantment",
    kind: "passive",
    display_name: "Efficient Weaving",
    description: "Your enchantment spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  clarity: {
    skill_id: "clarity",
    tree_id: "enchantment",
    kind: "ability",
    display_name: "Clarity",
    description:
      "A spell for your enchanter's wand: you and everyone near you regain mana three times as fast for fifteen seconds.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "lasting_enchantments", rank: 1 }],
    ability: { kind: "spell", spell_id: "clarity" },
  },
  deft_weaving: {
    skill_id: "deft_weaving",
    tree_id: "enchantment",
    kind: "passive",
    display_name: "Deft Weaving",
    description: "Your enchantment spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "efficient_weaving", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  aegis: {
    skill_id: "aegis",
    tree_id: "enchantment",
    kind: "ability",
    display_name: "Aegis",
    description:
      "A spell for your enchanter's wand: warding light that softens every hit you and everyone near you takes.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "clarity", rank: 1 }],
    ability: { kind: "spell", spell_id: "aegis" },
  },
  wayfarers_blessing: {
    skill_id: "wayfarers_blessing",
    tree_id: "enchantment",
    kind: "ability",
    display_name: "Wayfarer's Blessing",
    description:
      "A spell for your enchanter's wand, learned only from the Grimoire of the Wayfarer's Blessing: your whole party quickened, light-footed and walking on water.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "aegis", rank: 1 }],
    ability: { kind: "spell", spell_id: "wayfarers_blessing" },
    grimoire: "grimoire_wayfarers_blessing",
  },
  battle_hymn: {
    skill_id: "battle_hymn",
    tree_id: "enchantment",
    kind: "ability",
    display_name: "Battle Hymn",
    description:
      "A spell for your enchanter's wand: a hymn that makes you and everyone near you strike harder and move quicker.",
    max_rank: 1,
    tier: 3,
    column: 2,
    requires: [{ skill_id: "deft_weaving", rank: 1 }],
    ability: { kind: "spell", spell_id: "battle_hymn" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
