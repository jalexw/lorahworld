// The wind school's spells: the wind staff's own gust, and the ones the
// wind magic tree teaches — Waldgose only from its grimoire.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const WIND_SPELLS = {
  wind_gust: {
    spell_id: "wind_gust",
    display_name: "Wind Gust",
    description:
      "Looses a whirling gust of air that scatters on the first thing it hits. The cheapest and fastest of the staves' own spells, and the lightest hitting.",
    icon_path: "/spells/wind_gust.png",
    governing_stat: "wind_magic",
    skill_tree_id: "wind_magic",
    mana_cost: 12,
    cooldown_seconds: 0.5,
    effect: {
      kind: "projectile",
      projectile_type_id: "wind_gust",
      impact: { kind: "damage", amount: 12 },
      speed: 40,
      lifetime_seconds: 2.0,
      hit_radius: 0.55,
    },
  },
  zephyr_dart: {
    spell_id: "zephyr_dart",
    display_name: "Zephyr Dart",
    description:
      "Shoots a thin needle of air faster than anything else in the world flies. Hard to aim at a crowd, easy to land on a runner.",
    icon_path: "/spells/zephyr_dart.png",
    governing_stat: "wind_magic",
    skill_tree_id: "wind_magic",
    mana_cost: 15,
    cooldown_seconds: 0.6,
    effect: {
      kind: "projectile",
      projectile_type_id: "wind_gust",
      impact: { kind: "damage", amount: 18 },
      speed: 65,
      lifetime_seconds: 1.5,
      hit_radius: 0.3,
      scale: 0.5,
    },
  },
  gale: {
    spell_id: "gale",
    display_name: "Gale",
    description: "Looses three gusts at once in a broad fan.",
    icon_path: "/spells/gale.png",
    governing_stat: "wind_magic",
    skill_tree_id: "wind_magic",
    mana_cost: 28,
    cooldown_seconds: 1.2,
    effect: {
      kind: "projectile",
      projectile_type_id: "wind_gust",
      impact: { kind: "damage", amount: 10 },
      speed: 38,
      lifetime_seconds: 1.8,
      hit_radius: 0.5,
      count: 3,
      spread_radians: 0.7,
      scale: 0.8,
    },
  },
  feather_step: {
    spell_id: "feather_step",
    display_name: "Feather Step",
    description:
      "The wind gets under your heels: for twenty seconds you jump higher and drift back down as gently as a feather.",
    icon_path: "/spells/feather_step.png",
    governing_stat: "wind_magic",
    skill_tree_id: "wind_magic",
    mana_cost: 20,
    cooldown_seconds: 1.0,
    recast_seconds: 15,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "featherfall", duration_seconds: 20, magnitude: 0.3 }],
    },
  },
  waldgose: {
    spell_id: "waldgose",
    display_name: "Waldgose",
    description:
      "Tornado magic: a howling cyclone springs up where you aim, battering everything caught in it and holding it helpless in the winds for a moment.",
    icon_path: "/spells/waldgose.png",
    governing_stat: "wind_magic",
    skill_tree_id: "wind_magic",
    mana_cost: 65,
    cooldown_seconds: 2.0,
    recast_seconds: 12,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 30,
      radius: 4,
      damage: 45,
      effects: [{ effect_id: "bound", duration_seconds: 1.5 }],
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
