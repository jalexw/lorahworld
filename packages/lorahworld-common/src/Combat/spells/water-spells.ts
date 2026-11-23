// The water school's spells: the water staff's own waterball, and the ones
// the water magic tree teaches — Water Walking for a whole party, and the
// Maelstrom only from its grimoire.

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
  water_walking: {
    spell_id: "water_walking",
    display_name: "Water Walking",
    description:
      "An old travellers' spell: for thirty seconds open water bears you up like solid ground — you, and everyone standing within six blocks of you, so a whole party can cross a lake together. Mind where you stand when it fades.",
    icon_path: "/spells/water_walking.png",
    governing_stat: "water_magic",
    skill_tree_id: "water_magic",
    mana_cost: 30,
    cooldown_seconds: 1.0,
    recast_seconds: 20,
    effect: {
      kind: "aura_buff",
      radius: 6,
      effects: [{ effect_id: "water_walking", duration_seconds: 30 }],
    },
  },
  maelstrom: {
    spell_id: "maelstrom",
    display_name: "Maelstrom",
    description:
      "A whirlpool torn open where you aim, dragging at everything within it: it wounds, and leaves the survivors sodden and slow.",
    icon_path: "/spells/maelstrom.png",
    governing_stat: "water_magic",
    skill_tree_id: "water_magic",
    mana_cost: 65,
    cooldown_seconds: 2.0,
    recast_seconds: 12,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 30,
      radius: 4.5,
      damage: 40,
      effects: [{ effect_id: "chilled", duration_seconds: 4, magnitude: 0.5 }],
    },
  },
  tidal_wave: {
    spell_id: "tidal_wave",
    display_name: "Tidal Wave",
    description:
      "A wall of water surges out in front of you, eight blocks out and wide: it bowls over everything in its way, throwing it four blocks back, sodden and slow.",
    icon_path: "/spells/tidal_wave.png",
    governing_stat: "water_magic",
    skill_tree_id: "water_magic",
    mana_cost: 42,
    cooldown_seconds: 1.6,
    recast_seconds: 8,
    effect: {
      kind: "cone_strike",
      range: 8,
      half_angle_radians: 0.7,
      damage: 20,
      knockback: 4,
      effects: [{ effect_id: "chilled", duration_seconds: 3, magnitude: 0.4 }],
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
