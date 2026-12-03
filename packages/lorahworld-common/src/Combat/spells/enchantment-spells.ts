// The enchantment school's spells — magic woven into living things rather
// than hurled at them: the enchanter's wand's own Boon (left click, a
// quickening sent to an ally) and Lumen (right click), and the ones the
// enchantment tree teaches — the Wayfarer's Blessing only from its
// grimoire. Its spells wound nothing; laying them on players trains it.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const ENCHANTMENT_SPELLS = {
  boon: {
    spell_id: "boon",
    display_name: "Boon",
    description:
      "Sends a mote of golden light along your aim that passes through monsters to quicken the first ally it touches for twelve seconds. It never turns back to its caster.",
    icon_path: "/spells/boon.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 15,
    cooldown_seconds: 0.8,
    effect: {
      kind: "projectile",
      projectile_type_id: "boon_orb",
      impact: {
        kind: "buff",
        effects: [{ effect_id: "haste", duration_seconds: 12, magnitude: 0.3 }],
      },
      speed: 24,
      lifetime_seconds: 2.5,
      hit_radius: 0.6,
    },
  },
  lumen: {
    spell_id: "lumen",
    display_name: "Lumen",
    description:
      "The simplest magic there is: a mote of light that floats at your shoulder for three minutes, lighting the night, the caves and the dungeons around you.",
    icon_path: "/spells/lumen.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 10,
    cooldown_seconds: 0.5,
    recast_seconds: 3,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "lumen", duration_seconds: 180 }],
    },
  },
  haste: {
    spell_id: "haste",
    display_name: "Haste",
    description: "Quickens your own feet: for fifteen seconds you walk, run and sprint a third faster.",
    icon_path: "/spells/haste.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 25,
    cooldown_seconds: 1.0,
    recast_seconds: 20,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "haste", duration_seconds: 15, magnitude: 0.35 }],
    },
  },
  clarity: {
    spell_id: "clarity",
    display_name: "Clarity",
    description:
      "Stills the minds of you and your party within eight blocks: for fifteen seconds your mana flows back three times as fast.",
    icon_path: "/spells/clarity.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 20,
    cooldown_seconds: 1.0,
    recast_seconds: 30,
    effect: {
      kind: "aura_buff",
      radius: 8,
      effects: [{ effect_id: "clarity", duration_seconds: 15, magnitude: 2 }],
    },
  },
  aegis: {
    spell_id: "aegis",
    display_name: "Aegis",
    description:
      "Wraps you and your party within eight blocks in warding light: for twelve seconds every hit any of you takes is softened by almost a third.",
    icon_path: "/spells/aegis.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 45,
    cooldown_seconds: 1.0,
    recast_seconds: 25,
    effect: {
      kind: "aura_buff",
      radius: 8,
      effects: [{ effect_id: "stoneskin", duration_seconds: 12, magnitude: 0.3 }],
    },
  },
  wayfarers_blessing: {
    spell_id: "wayfarers_blessing",
    display_name: "Wayfarer's Blessing",
    description:
      "The enchantment a hero's party crossed the continent with, from a grimoire: for forty-five seconds you and your party within ten blocks are quickened, light on your feet, and walk on water.",
    icon_path: "/spells/wayfarers_blessing.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 70,
    cooldown_seconds: 1.0,
    recast_seconds: 60,
    effect: {
      kind: "aura_buff",
      radius: 10,
      effects: [
        { effect_id: "haste", duration_seconds: 45, magnitude: 0.3 },
        { effect_id: "water_walking", duration_seconds: 45 },
        { effect_id: "featherfall", duration_seconds: 45, magnitude: 0.3 },
      ],
    },
  },
  battle_hymn: {
    spell_id: "battle_hymn",
    display_name: "Battle Hymn",
    description:
      "A rousing hymn rings out: for fifteen seconds you and your party within seven blocks strike a quarter harder and move a little quicker.",
    icon_path: "/spells/battle_hymn.png",
    governing_stat: "enchantment",
    skill_tree_id: "enchantment",
    mana_cost: 50,
    cooldown_seconds: 1.0,
    recast_seconds: 35,
    effect: {
      kind: "aura_buff",
      radius: 7,
      effects: [
        { effect_id: "empowered", duration_seconds: 15, magnitude: 0.25 },
        { effect_id: "haste", duration_seconds: 15, magnitude: 0.15 },
      ],
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
