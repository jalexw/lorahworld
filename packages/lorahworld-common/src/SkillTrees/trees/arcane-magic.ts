// arcane-magic.ts
//
// The arcane school — the ordinary magic of the continent's mages, after
// the magic of the anime Frieren. Trained by wounding mobs with arcane
// spells (and by the barriers and concealment it lays on its caster);
// spent on passives that tune them and on the spells a mage's wand can be
// taught. Its deepest spells — Sorganeil's binding, Catastravia's storm of
// light, Judradjim's lightning — are grand magic only a grimoire teaches.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const ARCANE_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "arcane_magic",
  display_name: "Arcane Magic",
  category: "magic",
  description:
    "The mage's craft: Zoltraak cast quicker and harder, concealed mana, and the grand magic of the grimoires.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with arcane spells: every point of damage is a point of experience, and a kill adds half the mob's health on top. Barriers and concealment laid on yourself earn half a point per second they last.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The arcane magic skills, keyed by id (each names this tree). */
export const ARCANE_MAGIC_SKILLS = {
  killing_magic: {
    skill_id: "killing_magic",
    tree_id: "arcane_magic",
    kind: "passive",
    display_name: "Killing Magic",
    description: "Your arcane spells deal 8% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_damage", per_rank: 0.08 },
  },
  mana_control: {
    skill_id: "mana_control",
    tree_id: "arcane_magic",
    kind: "passive",
    display_name: "Mana Control",
    description: "Your arcane spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  rapid_incantation: {
    skill_id: "rapid_incantation",
    tree_id: "arcane_magic",
    kind: "passive",
    display_name: "Rapid Incantation",
    description:
      "Your arcane spells are ready to cast again 10% sooner per rank — Zoltraak loosed as fast as you can think it.",
    max_rank: 2,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "killing_magic", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  mana_concealment: {
    skill_id: "mana_concealment",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Mana Concealment",
    description:
      "A spell for your mage's wand: hide your mana so monsters cannot sense you, until you wound something.",
    max_rank: 1,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "mana_control", rank: 1 }],
    ability: { kind: "spell", spell_id: "mana_concealment" },
  },
  sorganeil: {
    skill_id: "sorganeil",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Sorganeil",
    description:
      "A spell for your mage's wand, learned only from the Grimoire of Sorganeil: a ring of light that binds whatever it strikes in place.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "mana_concealment", rank: 1 }],
    ability: { kind: "spell", spell_id: "sorganeil" },
    grimoire: "grimoire_sorganeil",
  },
  catastravia: {
    skill_id: "catastravia",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Catastravia",
    description:
      "A spell for your mage's wand, learned only from the Grimoire of Catastravia: nine arrows of light loosed in a wide fan.",
    max_rank: 1,
    tier: 4,
    column: 0,
    requires: [{ skill_id: "sorganeil", rank: 1 }],
    ability: { kind: "spell", spell_id: "catastravia" },
    grimoire: "grimoire_catastravia",
  },
  judradjim: {
    skill_id: "judradjim",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Judradjim",
    description:
      "A spell for your mage's wand, learned only from the Grimoire of Judradjim: lightning called down where you aim.",
    max_rank: 1,
    tier: 4,
    column: 2,
    requires: [{ skill_id: "sorganeil", rank: 1 }],
    ability: { kind: "spell", spell_id: "judradjim" },
    grimoire: "grimoire_judradjim",
  },
  blink: {
    skill_id: "blink",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Blink",
    description:
      "A spell for your mage's wand: vanish and reappear up to nine blocks along your aim.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "blink" },
  },
  gravity_well: {
    skill_id: "gravity_well",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Gravity Well",
    description:
      "A spell for your mage's wand: a point of crushing weight where you aim that drags everything round it in and holds it.",
    max_rank: 1,
    tier: 3,
    column: 0,
    requires: [{ skill_id: "rapid_incantation", rank: 1 }],
    ability: { kind: "spell", spell_id: "gravity_well" },
  },
  starfall: {
    skill_id: "starfall",
    tree_id: "arcane_magic",
    kind: "ability",
    display_name: "Starfall",
    description:
      "A spell for your mage's wand: call a shower of falling stars down where you aim.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "sorganeil", rank: 1 }],
    ability: { kind: "spell", spell_id: "starfall" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
