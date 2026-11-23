// life-magic.ts
//
// The life school, shaped like every school tree (see `fire-magic.ts`) but
// trained by healing rather than wounding: every point of health its spells
// restore to a player, the caster included, is experience. Its passives
// tune life spells only, and it teaches the healing staff three more
// spells — two healing ones, and the flower field that makes a meadow.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const LIFE_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "life_magic",
  display_name: "Life Magic",
  category: "magic",
  description:
    "The life school: stronger healing for less mana, and the spells a healing staff can be taught.",
  training: "player_healing",
  experience_source:
    "Heal with life spells: every point of health your spells restore to a player — yourself included — is a point of experience.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The life magic skills, keyed by id (each names this tree). */
export const LIFE_MAGIC_SKILLS = {
  soothing_touch: {
    skill_id: "soothing_touch",
    tree_id: "life_magic",
    kind: "passive",
    display_name: "Soothing Touch",
    description: "Your life spells heal 8% more per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_healing", per_rank: 0.08 },
  },
  serene_focus: {
    skill_id: "serene_focus",
    tree_id: "life_magic",
    kind: "passive",
    display_name: "Serene Focus",
    description: "Your life spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  flower_field: {
    skill_id: "flower_field",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Flower Field",
    description:
      "A spell for your healing staff: make a meadow of flowers spring up from the grass around you.",
    max_rank: 1,
    tier: 1,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "flower_field" },
  },
  renewal: {
    skill_id: "renewal",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Renewal",
    description:
      "A spell for your healing staff: wrap yourself in slow, steady healing that mends far more than a mend, over several seconds.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "soothing_touch", rank: 1 }],
    ability: { kind: "spell", spell_id: "renewal" },
  },
  swift_grace: {
    skill_id: "swift_grace",
    tree_id: "life_magic",
    kind: "passive",
    display_name: "Swift Grace",
    description: "Your life spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "serene_focus", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  healing_wave: {
    skill_id: "healing_wave",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Healing Wave",
    description:
      "A spell for your healing staff: three healing orbs sent out in a fan, to mend a whole party at once.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "renewal", rank: 1 }],
    ability: { kind: "spell", spell_id: "healing_wave" },
  },
  sanctuary: {
    skill_id: "sanctuary",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Sanctuary",
    description:
      "A spell for your life focus, learned only from the Grimoire of Sanctuary: you and everyone near you are mended over eight seconds.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "healing_wave", rank: 1 }],
    ability: { kind: "spell", spell_id: "sanctuary" },
    grimoire: "grimoire_sanctuary",
  },
  life_drain: {
    skill_id: "life_drain",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Life Drain",
    description:
      "A spell for your life focus: a thread of light that wounds a foe and mends you by half of what it takes.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "life_drain" },
  },
  verdant_growth: {
    skill_id: "verdant_growth",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Verdant Growth",
    description:
      "A spell for your life focus: the crops and hives around you grow a stage at once.",
    max_rank: 1,
    tier: 3,
    column: 0,
    requires: [{ skill_id: "flower_field", rank: 1 }],
    ability: { kind: "spell", spell_id: "verdant_growth" },
  },
  entangling_roots: {
    skill_id: "entangling_roots",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Entangling Roots",
    description:
      "A spell for your life focus: roots burst up where you aim and hold everything there fast.",
    max_rank: 1,
    tier: 3,
    column: 2,
    requires: [{ skill_id: "swift_grace", rank: 1 }],
    ability: { kind: "spell", spell_id: "entangling_roots" },
  },
  sacred_grove: {
    skill_id: "sacred_grove",
    tree_id: "life_magic",
    kind: "ability",
    display_name: "Sacred Grove",
    description:
      "A spell for your life focus: a glade of light where you aim that mends everyone standing in it.",
    max_rank: 1,
    tier: 4,
    column: 0,
    requires: [{ skill_id: "verdant_growth", rank: 1 }],
    ability: { kind: "spell", spell_id: "sacred_grove" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
