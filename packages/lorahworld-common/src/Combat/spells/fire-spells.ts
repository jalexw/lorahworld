// The fire school's spells: the fire staff's own fireball, and the two the
// fire magic tree teaches (bound to a fire staff, see `@/ItemAbilities`).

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
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
