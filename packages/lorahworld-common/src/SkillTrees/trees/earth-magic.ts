// earth-magic.ts
//
// The earth school, shaped like every school tree (see `fire-magic.ts`):
// trained by wounding mobs with earth spells; its passives tune earth
// spells only, and it teaches the earth staff two more spells.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const EARTH_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "earth_magic",
  display_name: "Earth Magic",
  category: "magic",
  description:
    "The earth school: heavier stone for less mana, and the spells an earth staff can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with earth spells: every point of damage is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The earth magic skills, keyed by id (each names this tree). */
export const EARTH_MAGIC_SKILLS = {
  bedrock_might: {
    skill_id: "bedrock_might",
    tree_id: "earth_magic",
    kind: "passive",
    display_name: "Bedrock Might",
    description: "Your earth spells deal 8% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_damage", per_rank: 0.08 },
  },
  grounded_focus: {
    skill_id: "grounded_focus",
    tree_id: "earth_magic",
    kind: "passive",
    display_name: "Grounded Focus",
    description: "Your earth spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  pebble_spray: {
    skill_id: "pebble_spray",
    tree_id: "earth_magic",
    kind: "ability",
    display_name: "Pebble Spray",
    description:
      "A spell for your earth staff: four sharp pebbles flung in a fan.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "bedrock_might", rank: 1 }],
    ability: { kind: "spell", spell_id: "pebble_spray" },
  },
  rooted_rhythm: {
    skill_id: "rooted_rhythm",
    tree_id: "earth_magic",
    kind: "passive",
    display_name: "Rooted Rhythm",
    description: "Your earth spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "grounded_focus", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  boulder_toss: {
    skill_id: "boulder_toss",
    tree_id: "earth_magic",
    kind: "ability",
    display_name: "Boulder Toss",
    description:
      "A spell for your earth staff: heave a huge boulder that arcs down under its own weight and crushes whatever it lands on.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "pebble_spray", rank: 1 }],
    ability: { kind: "spell", spell_id: "boulder_toss" },
  },
  stoneskin: {
    skill_id: "stoneskin",
    tree_id: "earth_magic",
    kind: "ability",
    display_name: "Stoneskin",
    description:
      "A spell for your earth focus: fifteen seconds in which every hit you take is a third softer.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "stoneskin" },
  },
  earthquake: {
    skill_id: "earthquake",
    tree_id: "earth_magic",
    kind: "ability",
    display_name: "Earthquake",
    description:
      "A spell for your earth focus, learned only from the Grimoire of the Earthquake: the ground heaves all around you, battering and staggering everything on it.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "boulder_toss", rank: 1 }],
    ability: { kind: "spell", spell_id: "earthquake" },
    grimoire: "grimoire_earthquake",
  },
  fissure: {
    skill_id: "fissure",
    tree_id: "earth_magic",
    kind: "ability",
    display_name: "Fissure",
    description:
      "A spell for your earth focus: split the ground in a straight line ahead, battering and miring everything on the crack.",
    max_rank: 1,
    tier: 3,
    column: 0,
    requires: [{ skill_id: "pebble_spray", rank: 1 }],
    ability: { kind: "spell", spell_id: "fissure" },
  },
  quicksand: {
    skill_id: "quicksand",
    tree_id: "earth_magic",
    kind: "ability",
    display_name: "Quicksand",
    description:
      "A spell for your earth focus: turn the ground where you aim to sucking sand that mires everything wading in.",
    max_rank: 1,
    tier: 3,
    column: 2,
    requires: [{ skill_id: "rooted_rhythm", rank: 1 }],
    ability: { kind: "spell", spell_id: "quicksand" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
