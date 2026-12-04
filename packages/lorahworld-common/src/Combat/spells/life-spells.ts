// The life school's spells: the healing staff's own healing orb (left
// click) and mend (right click), and the ones the life magic tree teaches
// — Sanctuary only from its grimoire.

import { FLOWER_BLOCK_TYPES } from "@/Blocks/flower-block-types";
import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const LIFE_SPELLS = {
  healing_orb: {
    spell_id: "healing_orb",
    display_name: "Healing Orb",
    description:
      "Sends a soft orb of life drifting along your aim that mends the first living thing it touches — an ally, or a mob, so aim with care. It never turns back to heal its caster.",
    icon_path: "/spells/healing_orb.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 20,
    cooldown_seconds: 1.0,
    effect: {
      kind: "projectile",
      projectile_type_id: "healing_orb",
      impact: { kind: "heal", amount: 20 },
      speed: 22,
      lifetime_seconds: 2.5,
      hit_radius: 0.6,
    },
  },
  mend: {
    spell_id: "mend",
    display_name: "Mend",
    description:
      "Knits your own wounds closed at once. Cannot be cast at full health, and heals no further than your maximum.",
    icon_path: "/spells/mend.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 30,
    cooldown_seconds: 2.0,
    effect: {
      kind: "self_heal",
      heal_amount: 30,
    },
  },
  renewal: {
    spell_id: "renewal",
    display_name: "Renewal",
    description:
      "Wraps you in slow, steady healing: twice what a mend restores, paid out over six seconds, and stacking with food. Cannot be cast at full health.",
    icon_path: "/spells/renewal.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 40,
    cooldown_seconds: 4.0,
    effect: {
      kind: "self_regen",
      heal_amount: 60,
      duration_seconds: 6,
    },
  },
  healing_wave: {
    spell_id: "healing_wave",
    display_name: "Healing Wave",
    description:
      "Sends three healing orbs out in a fan, to mend a whole party at once — or three mobs, so aim with care.",
    icon_path: "/spells/healing_wave.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 45,
    cooldown_seconds: 2.0,
    effect: {
      kind: "projectile",
      projectile_type_id: "healing_orb",
      impact: { kind: "heal", amount: 15 },
      speed: 20,
      lifetime_seconds: 2.5,
      hit_radius: 0.6,
      count: 3,
      spread_radians: 0.6,
      scale: 0.8,
    },
  },
  flower_field: {
    spell_id: "flower_field",
    display_name: "Flower Field",
    description:
      "Coaxes a meadow out of the grass around you: a few kinds of flower spring up in clumps of their own, as real as any planted by hand. Needs open, level grass within reach.",
    icon_path: "/spells/flower_field.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 25,
    cooldown_seconds: 3.0,
    effect: {
      kind: "flower_field",
      radius: 4.5,
      max_flowers: 18,
      clumps: 3,
      flowers: FLOWER_BLOCK_TYPES,
    },
  },
  sanctuary: {
    spell_id: "sanctuary",
    display_name: "Sanctuary",
    description:
      "Hallowed ground: you and your party within eight blocks of you are mended over eight seconds, stacking with food and Renewal. Cannot be cast when nobody in reach is hurt.",
    icon_path: "/spells/sanctuary.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 70,
    cooldown_seconds: 2.0,
    recast_seconds: 20,
    effect: {
      kind: "aura_heal",
      radius: 8,
      heal_amount: 60,
      duration_seconds: 8,
    },
  },
  life_drain: {
    spell_id: "life_drain",
    display_name: "Life Drain",
    description:
      "A thread of dark green light that wounds the first thing it touches and flows back to mend you by half of what it took. It trains life magic by the health it returns.",
    icon_path: "/spells/life_drain.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 22,
    cooldown_seconds: 1.0,
    effect: {
      kind: "projectile",
      projectile_type_id: "life_drain",
      impact: { kind: "damage", amount: 18, drain: 0.5 },
      speed: 26,
      lifetime_seconds: 2.0,
      hit_radius: 0.4,
    },
  },
  verdant_growth: {
    spell_id: "verdant_growth",
    display_name: "Verdant Growth",
    description:
      "A little magic for everyday life: every crop within six blocks of you grows a stage at once, and every bee hive fills a little. Needs something growing in reach.",
    icon_path: "/spells/verdant_growth.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 35,
    cooldown_seconds: 1.0,
    recast_seconds: 20,
    effect: {
      kind: "grow_crops",
      radius: 6,
      stages: 1,
    },
  },
  entangling_roots: {
    spell_id: "entangling_roots",
    display_name: "Entangling Roots",
    description:
      "Roots burst up out of the ground where you aim and wrap round everything within three and a half blocks, holding it fast for three seconds.",
    icon_path: "/spells/entangling_roots.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 40,
    cooldown_seconds: 1.2,
    recast_seconds: 12,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 26,
      radius: 3.5,
      damage: 10,
      effects: [{ effect_id: "bound", duration_seconds: 3 }],
    },
  },
  sacred_grove: {
    spell_id: "sacred_grove",
    display_name: "Sacred Grove",
    description:
      "A glade of blossoming light springs up where you aim: for ten seconds everyone standing within four and a half blocks of its heart is mended every second.",
    icon_path: "/spells/sacred_grove.png",
    governing_stat: "life_magic",
    skill_tree_id: "life_magic",
    mana_cost: 55,
    cooldown_seconds: 1.5,
    recast_seconds: 22,
    effect: {
      kind: "zone",
      target: "aim",
      range: 20,
      radius: 4.5,
      duration_seconds: 10,
      pulse_seconds: 1,
      heal: 6,
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
