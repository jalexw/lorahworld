// The arcane school's spells — the ordinary magic of the continent's mages,
// after the magic of the anime Frieren: the mage's wand's own Zoltraak
// (left click) and Defensive Magic (right click), and the ones the arcane
// magic tree teaches — Sorganeil, Catastravia and Judradjim only from
// their grimoires.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const ARCANE_SPELLS = {
  zoltraak: {
    spell_id: "zoltraak",
    display_name: "Zoltraak",
    description:
      "The Killing Magic, once a demon's terror — studied for eighty years until every mage could cast it, and now called ordinary offensive magic: a lance of pale light, cheap, quick and the fastest bolt there is.",
    icon_path: "/spells/zoltraak.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 9,
    cooldown_seconds: 0.5,
    effect: {
      kind: "projectile",
      projectile_type_id: "zoltraak",
      impact: { kind: "damage", amount: 14 },
      speed: 45,
      lifetime_seconds: 1.8,
      hit_radius: 0.3,
    },
  },
  defensive_magic: {
    spell_id: "defensive_magic",
    display_name: "Defensive Magic",
    description:
      "Ordinary defensive magic: a shell of hexagonal wards around you that soaks up the next 40 damage you take, for ten seconds or until it breaks.",
    icon_path: "/spells/defensive_magic.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 25,
    cooldown_seconds: 0.5,
    recast_seconds: 12,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "barrier", duration_seconds: 10, magnitude: 40 }],
    },
  },
  mana_concealment: {
    spell_id: "mana_concealment",
    display_name: "Mana Concealment",
    description:
      "Hide your mana the way the old elves do: for thirty seconds monsters cannot sense you at all, and any already after you lose you — until you wound something, which gives you away.",
    icon_path: "/spells/mana_concealment.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 20,
    cooldown_seconds: 1.0,
    recast_seconds: 30,
    effect: {
      kind: "self_buff",
      effects: [{ effect_id: "concealed", duration_seconds: 30 }],
    },
  },
  sorganeil: {
    spell_id: "sorganeil",
    display_name: "Sorganeil",
    description:
      "Binding magic from a grimoire: a ring of light flies along your gaze and locks whatever it strikes in place for four seconds — unable to move, strike or flee.",
    icon_path: "/spells/sorganeil.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 35,
    cooldown_seconds: 1.0,
    recast_seconds: 12,
    effect: {
      kind: "projectile",
      projectile_type_id: "sorganeil",
      impact: {
        kind: "damage",
        amount: 5,
        effects: [{ effect_id: "bound", duration_seconds: 4 }],
      },
      speed: 30,
      lifetime_seconds: 1.5,
      hit_radius: 0.45,
    },
  },
  catastravia: {
    spell_id: "catastravia",
    display_name: "Catastravia",
    description:
      "Grand offensive magic from a grimoire: a storm of nine arrows of light loosed in a wide fan, each a Zoltraak's worth of hurt, to sweep a whole field clear.",
    icon_path: "/spells/catastravia.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 60,
    cooldown_seconds: 1.5,
    recast_seconds: 10,
    effect: {
      kind: "projectile",
      projectile_type_id: "light_arrow",
      impact: { kind: "damage", amount: 12 },
      speed: 36,
      lifetime_seconds: 1.5,
      hit_radius: 0.3,
      count: 9,
      spread_radians: 1.1,
    },
  },
  judradjim: {
    spell_id: "judradjim",
    display_name: "Judradjim",
    description:
      "Lightning-summoning magic from a grimoire: a bolt crashes down out of the sky where you aim, wounding everything near it and stunning what survives.",
    icon_path: "/spells/judradjim.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 55,
    cooldown_seconds: 1.5,
    recast_seconds: 10,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 40,
      radius: 3,
      damage: 50,
      effects: [{ effect_id: "bound", duration_seconds: 1 }],
    },
  },
  blink: {
    spell_id: "blink",
    display_name: "Blink",
    description:
      "Step through space: you vanish and reappear up to nine blocks along your aim — stopped short by any wall in the way. Blink over a drop and you reappear in the air.",
    icon_path: "/spells/blink.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 20,
    cooldown_seconds: 0.5,
    recast_seconds: 6,
    effect: {
      kind: "blink",
      distance: 9,
    },
  },
  gravity_well: {
    spell_id: "gravity_well",
    display_name: "Gravity Well",
    description:
      "Tears open a point of crushing weight where you aim: everything within five and a half blocks is dragged in towards it and held there a moment, bunched up for your next spell.",
    icon_path: "/spells/gravity_well.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 48,
    cooldown_seconds: 1.5,
    recast_seconds: 12,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 28,
      radius: 5.5,
      damage: 14,
      pull: 3.5,
      effects: [{ effect_id: "bound", duration_seconds: 1.2 }],
    },
  },
  starfall: {
    spell_id: "starfall",
    display_name: "Starfall",
    description:
      "Calls the stars down where you aim: ten falling stars streak out of the sky one after another, each bursting on the first thing it strikes within four and a half blocks of the spot.",
    icon_path: "/spells/starfall.png",
    governing_stat: "arcane_magic",
    skill_tree_id: "arcane_magic",
    mana_cost: 70,
    cooldown_seconds: 2.0,
    recast_seconds: 15,
    effect: {
      kind: "sky_barrage",
      range: 32,
      radius: 4.5,
      count: 10,
      height: 14,
      stagger_height: 10,
      projectile_type_id: "falling_star",
      impact: { kind: "damage", amount: 16 },
      speed: 26,
      hit_radius: 0.55,
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
