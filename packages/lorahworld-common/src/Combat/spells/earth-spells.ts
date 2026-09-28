// The earth school's spells: the earth staff's own rock blast, and the two
// the earth magic tree teaches.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const EARTH_SPELLS = {
  rock_blast: {
    spell_id: "rock_blast",
    display_name: "Rock Blast",
    description:
      "Hurls a jagged boulder that shatters on the first thing it hits. Slow to fly and slow to recast, but it hits harder than any other staff's own spell.",
    icon_path: "/spells/rock_blast.png",
    governing_stat: "earth_magic",
    skill_tree_id: "earth_magic",
    mana_cost: 35,
    cooldown_seconds: 1.5,
    effect: {
      kind: "projectile",
      projectile_type_id: "rock_blast",
      impact: { kind: "damage", amount: 40 },
      speed: 18,
      lifetime_seconds: 3.0,
      hit_radius: 0.5,
    },
  },
  pebble_spray: {
    spell_id: "pebble_spray",
    display_name: "Pebble Spray",
    description: "Flings four sharp pebbles in a fan.",
    icon_path: "/spells/pebble_spray.png",
    governing_stat: "earth_magic",
    skill_tree_id: "earth_magic",
    mana_cost: 26,
    cooldown_seconds: 1.2,
    effect: {
      kind: "projectile",
      projectile_type_id: "rock_blast",
      impact: { kind: "damage", amount: 11 },
      speed: 24,
      lifetime_seconds: 2.0,
      hit_radius: 0.3,
      count: 4,
      spread_radians: 0.5,
      scale: 0.45,
    },
  },
  boulder_toss: {
    spell_id: "boulder_toss",
    display_name: "Boulder Toss",
    description:
      "Heaves a huge boulder that arcs down under its own weight — aim high to throw it far — and crushes whatever it lands on.",
    icon_path: "/spells/boulder_toss.png",
    governing_stat: "earth_magic",
    skill_tree_id: "earth_magic",
    mana_cost: 60,
    cooldown_seconds: 3.5,
    effect: {
      kind: "projectile",
      projectile_type_id: "rock_blast",
      impact: { kind: "damage", amount: 75 },
      speed: 20,
      lifetime_seconds: 4.0,
      hit_radius: 0.9,
      gravity: 12,
      scale: 2.0,
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
