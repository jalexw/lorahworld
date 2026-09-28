// The water school's spells: the water staff's own waterball, and the two
// the water magic tree teaches.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const WATER_SPELLS = {
  waterball: {
    spell_id: "waterball",
    display_name: "Waterball",
    description:
      "Flings a sphere of water that splashes apart on the first thing it hits. Cheaper and quicker than a fireball, but it hits softer.",
    icon_path: "/spells/waterball.png",
    governing_stat: "water_magic",
    skill_tree_id: "water_magic",
    mana_cost: 18,
    cooldown_seconds: 0.75,
    effect: {
      kind: "projectile",
      projectile_type_id: "waterball",
      impact: { kind: "damage", amount: 18 },
      speed: 30,
      lifetime_seconds: 2.5,
      hit_radius: 0.45,
    },
  },
  water_jet: {
    spell_id: "water_jet",
    display_name: "Water Jet",
    description:
      "Squirts a small, fast jet of water. It stings rather than bruises, but it costs next to nothing and is ready again almost at once.",
    icon_path: "/spells/water_jet.png",
    governing_stat: "water_magic",
    skill_tree_id: "water_magic",
    mana_cost: 8,
    cooldown_seconds: 0.3,
    effect: {
      kind: "projectile",
      projectile_type_id: "waterball",
      impact: { kind: "damage", amount: 10 },
      speed: 45,
      lifetime_seconds: 1.5,
      hit_radius: 0.3,
      scale: 0.55,
    },
  },
  bubble_barrage: {
    spell_id: "bubble_barrage",
    display_name: "Bubble Barrage",
    description:
      "Sprays five bubbles in a wide fan. Each is a light hit, but little in front of you escapes all five.",
    icon_path: "/spells/bubble_barrage.png",
    governing_stat: "water_magic",
    skill_tree_id: "water_magic",
    mana_cost: 30,
    cooldown_seconds: 1.4,
    effect: {
      kind: "projectile",
      projectile_type_id: "waterball",
      impact: { kind: "damage", amount: 8 },
      speed: 22,
      lifetime_seconds: 1.8,
      hit_radius: 0.35,
      count: 5,
      spread_radians: 0.9,
      scale: 0.5,
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
