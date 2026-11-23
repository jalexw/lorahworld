// water-magic.ts
//
// The water school, shaped like every school tree (see `fire-magic.ts`):
// trained by wounding mobs with water spells; its passives tune water
// spells only, and it teaches the water staff two more spells.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const WATER_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "water_magic",
  display_name: "Water Magic",
  category: "magic",
  description:
    "The water school: heavier splashes for less mana, and the spells a water staff can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with water spells: every point of damage is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The water magic skills, keyed by id (each names this tree). */
export const WATER_MAGIC_SKILLS = {
  tidecaller: {
    skill_id: "tidecaller",
    tree_id: "water_magic",
    kind: "passive",
    display_name: "Tidecaller",
    description: "Your water spells deal 8% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_damage", per_rank: 0.08 },
  },
  still_waters: {
    skill_id: "still_waters",
    tree_id: "water_magic",
    kind: "passive",
    display_name: "Still Waters",
    description: "Your water spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  water_jet: {
    skill_id: "water_jet",
    tree_id: "water_magic",
    kind: "ability",
    display_name: "Water Jet",
    description:
      "A spell for your water staff: a quick, cheap jet of water you can fire again almost at once.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "tidecaller", rank: 1 }],
    ability: { kind: "spell", spell_id: "water_jet" },
  },
  flowing_form: {
    skill_id: "flowing_form",
    tree_id: "water_magic",
    kind: "passive",
    display_name: "Flowing Form",
    description: "Your water spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "still_waters", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  bubble_barrage: {
    skill_id: "bubble_barrage",
    tree_id: "water_magic",
    kind: "ability",
    display_name: "Bubble Barrage",
    description:
      "A spell for your water staff: five bubbles sprayed in a wide fan, to catch whatever is in front of you.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "water_jet", rank: 1 }],
    ability: { kind: "spell", spell_id: "bubble_barrage" },
  },
  water_walking: {
    skill_id: "water_walking",
    tree_id: "water_magic",
    kind: "ability",
    display_name: "Water Walking",
    description:
      "A spell for your water focus: you and everyone beside you walk on open water for thirty seconds.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "water_walking" },
  },
  maelstrom: {
    skill_id: "maelstrom",
    tree_id: "water_magic",
    kind: "ability",
    display_name: "Maelstrom",
    description:
      "A spell for your water focus, learned only from the Grimoire of the Maelstrom: a whirlpool where you aim that wounds and slows everything in it.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "bubble_barrage", rank: 1 }],
    ability: { kind: "spell", spell_id: "maelstrom" },
    grimoire: "grimoire_maelstrom",
  },
  tidal_wave: {
    skill_id: "tidal_wave",
    tree_id: "water_magic",
    kind: "ability",
    display_name: "Tidal Wave",
    description:
      "A spell for your water focus: a wave that surges out in front of you, bowling everything in its way back.",
    max_rank: 1,
    tier: 3,
    column: 0,
    requires: [{ skill_id: "water_jet", rank: 1 }],
    ability: { kind: "spell", spell_id: "tidal_wave" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
