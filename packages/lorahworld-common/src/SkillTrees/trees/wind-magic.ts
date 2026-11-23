// wind-magic.ts
//
// The wind school, shaped like every school tree (see `fire-magic.ts`):
// trained by wounding mobs with wind spells; its passives tune wind spells
// only, and it teaches the wind staff two more spells.

import type { SkillDefinition, SkillTreeDefinition } from "../SkillDefinition";
import type { SkillId } from "../SkillId";

export const WIND_MAGIC_SKILL_TREE: SkillTreeDefinition = {
  tree_id: "wind_magic",
  display_name: "Wind Magic",
  category: "magic",
  description:
    "The wind school: keener gusts for less mana, and the spells a wind staff can be taught.",
  training: "mob_damage",
  experience_source:
    "Wound mobs with wind spells: every point of damage is a point of experience, and a kill adds half the mob's health on top.",
  tier_point_requirements: [0, 3, 6, 9],
  column_count: 3,
};

/** The wind magic skills, keyed by id (each names this tree). */
export const WIND_MAGIC_SKILLS = {
  sharp_winds: {
    skill_id: "sharp_winds",
    tree_id: "wind_magic",
    kind: "passive",
    display_name: "Sharp Winds",
    description: "Your wind spells deal 8% more damage per rank.",
    max_rank: 3,
    tier: 1,
    column: 0,
    requires: [],
    effect: { modifier: "spell_damage", per_rank: 0.08 },
  },
  calm_breath: {
    skill_id: "calm_breath",
    tree_id: "wind_magic",
    kind: "passive",
    display_name: "Calm Breath",
    description: "Your wind spells cost 8% less mana per rank.",
    max_rank: 3,
    tier: 1,
    column: 2,
    requires: [],
    effect: { modifier: "spell_mana_cost", per_rank: 0.08 },
  },
  zephyr_dart: {
    skill_id: "zephyr_dart",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Zephyr Dart",
    description:
      "A spell for your wind staff: a needle of air that flies faster than anything else and stings harder than a gust.",
    max_rank: 1,
    tier: 2,
    column: 0,
    requires: [{ skill_id: "sharp_winds", rank: 1 }],
    ability: { kind: "spell", spell_id: "zephyr_dart" },
  },
  tailwind: {
    skill_id: "tailwind",
    tree_id: "wind_magic",
    kind: "passive",
    display_name: "Tailwind",
    description: "Your wind spells are ready to cast again 10% sooner per rank.",
    max_rank: 2,
    tier: 2,
    column: 2,
    requires: [{ skill_id: "calm_breath", rank: 1 }],
    effect: { modifier: "spell_cooldown", per_rank: 0.1 },
  },
  gale: {
    skill_id: "gale",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Gale",
    description:
      "A spell for your wind staff: three gusts loosed in a broad fan at once.",
    max_rank: 1,
    tier: 3,
    column: 1,
    requires: [{ skill_id: "zephyr_dart", rank: 1 }],
    ability: { kind: "spell", spell_id: "gale" },
  },
  feather_step: {
    skill_id: "feather_step",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Feather Step",
    description:
      "A spell for your wind focus: twenty seconds of higher jumps and feather-light falls.",
    max_rank: 1,
    tier: 2,
    column: 1,
    requires: [],
    ability: { kind: "spell", spell_id: "feather_step" },
  },
  waldgose: {
    skill_id: "waldgose",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Waldgose",
    description:
      "A spell for your wind focus, learned only from the Grimoire of Waldgose: a tornado where you aim that batters and holds everything in it.",
    max_rank: 1,
    tier: 4,
    column: 1,
    requires: [{ skill_id: "gale", rank: 1 }],
    ability: { kind: "spell", spell_id: "waldgose" },
    grimoire: "grimoire_waldgose",
  },
  repulse: {
    skill_id: "repulse",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Repulse",
    description:
      "A spell for your wind focus: a burst of wind that throws everything around you back.",
    max_rank: 1,
    tier: 3,
    column: 0,
    requires: [{ skill_id: "zephyr_dart", rank: 1 }],
    ability: { kind: "spell", spell_id: "repulse" },
  },
  chain_lightning: {
    skill_id: "chain_lightning",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Chain Lightning",
    description:
      "A spell for your wind focus: a bolt that leaps from foe to foe.",
    max_rank: 1,
    tier: 3,
    column: 2,
    requires: [{ skill_id: "tailwind", rank: 1 }],
    ability: { kind: "spell", spell_id: "chain_lightning" },
  },
  storm_step: {
    skill_id: "storm_step",
    tree_id: "wind_magic",
    kind: "ability",
    display_name: "Storm Step",
    description:
      "A spell for your wind focus: streak along your aim as the wind, cutting through everything you pass.",
    max_rank: 1,
    tier: 4,
    column: 0,
    requires: [{ skill_id: "repulse", rank: 1 }],
    ability: { kind: "spell", spell_id: "storm_step" },
  },
} as const satisfies Partial<Record<SkillId, SkillDefinition>>;
