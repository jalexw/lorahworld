// The fire school's spells: the fire staff's own fireball, and the ones the
// fire magic tree teaches (bound to a fire staff or an ember wand, see
// `@/ItemAbilities`) — Hellfire only from its grimoire.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const FIRE_SPELLS = {
  fireball: {
    spell_id: "fireball",
    display_name: "Fireball",
    description: "Hurls a ball of fire that bursts on the first thing it hits.",
    icon_path: "/spells/fireball.png",
    governing_stat: "fire_magic",
    skill_tree_id: "fire_magic",
    mana_cost: 25,
    cooldown_seconds: 1.0,
    effect: {
      kind: "projectile",
      projectile_type_id: "fireball",
      impact: { kind: "damage", amount: 25 },
      speed: 25,
      lifetime_seconds: 2.5,
      hit_radius: 0.45,
    },
  },
  ember_volley: {
    spell_id: "ember_volley",
    display_name: "Ember Volley",
    description:
      "Flings three embers in a fan. Each hits softer than a fireball, but together they cover a wide front.",
    icon_path: "/spells/ember_volley.png",
    governing_stat: "fire_magic",
    skill_tree_id: "fire_magic",
    mana_cost: 30,
    cooldown_seconds: 1.2,
    effect: {
      kind: "projectile",
      projectile_type_id: "fireball",
      impact: { kind: "damage", amount: 12 },
      speed: 26,
      lifetime_seconds: 2.0,
      hit_radius: 0.35,
      count: 3,
      spread_radians: 0.35,
      scale: 0.6,
    },
  },
  meteor: {
    spell_id: "meteor",
    display_name: "Meteor",
    description:
      "Calls down a great slow ball of flame, wide enough to be hard to dodge and hot enough to fell most things in one blow.",
    icon_path: "/spells/meteor.png",
    governing_stat: "fire_magic",
    skill_tree_id: "fire_magic",
    mana_cost: 55,
    cooldown_seconds: 3.0,
    effect: {
      kind: "projectile",
      projectile_type_id: "fireball",
      impact: { kind: "damage", amount: 60 },
      speed: 14,
      lifetime_seconds: 3.5,
      hit_radius: 0.8,
      scale: 2.2,
    },
  },
  inner_fire: {
    spell_id: "inner_fire",
    display_name: "Inner Fire",
    description:
      "Stokes the fire within you: for twelve seconds every blow you strike, spell you hurl and arrow you loose hits a quarter harder.",
    icon_path: "/spells/inner_fire.png",
    governing_stat: "fire_magic",
    skill_tree_id: "fire_magic",
    mana_cost: 30,
    cooldown_seconds: 1.0,
    recast_seconds: 30,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "empowered", duration_seconds: 12, magnitude: 0.25 }],
    },
  },
  hellfire: {
    spell_id: "hellfire",
    display_name: "Hellfire",
    description:
      "Summoning magic out of a forbidden grimoire: hellfire erupts from the ground where you aim, scorching everything around it and leaving whatever survives ablaze.",
    icon_path: "/spells/hellfire.png",
    governing_stat: "fire_magic",
    skill_tree_id: "fire_magic",
    mana_cost: 70,
    cooldown_seconds: 2.0,
    recast_seconds: 12,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 32,
      radius: 3.5,
      damage: 55,
      effects: [{ effect_id: "burning", duration_seconds: 4, magnitude: 6 }],
    },
  },
  flame_ward: {
    spell_id: "flame_ward",
    display_name: "Flame Ward",
    description:
      "Wraps you in a mantle of fire for twenty seconds: anything that strikes you in melee is burned for 8 and set alight.",
    icon_path: "/spells/flame_ward.png",
    governing_stat: "fire_magic",
    skill_tree_id: "fire_magic",
    mana_cost: 30,
    cooldown_seconds: 1.0,
    recast_seconds: 25,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "flame_ward", duration_seconds: 20, magnitude: 8 }],
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
