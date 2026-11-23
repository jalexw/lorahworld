// The frost school's spells: the frost wand's own ice shard (left click)
// and frost nova (right click), and the ones the frost magic tree teaches
// — the Blizzard only from its grimoire. Frost slows what it strikes.

import type { SpellDefinition } from "./SpellDefinition";
import type { SpellId } from "./SpellId";

export const FROST_SPELLS = {
  ice_shard: {
    spell_id: "ice_shard",
    display_name: "Ice Shard",
    description:
      "Flings a splinter of ice that numbs whatever it strikes, slowing it for a few seconds.",
    icon_path: "/spells/ice_shard.png",
    governing_stat: "frost_magic",
    skill_tree_id: "frost_magic",
    mana_cost: 14,
    cooldown_seconds: 0.8,
    effect: {
      kind: "projectile",
      projectile_type_id: "ice_shard",
      impact: {
        kind: "damage",
        amount: 16,
        effects: [{ effect_id: "chilled", duration_seconds: 2.5, magnitude: 0.45 }],
      },
      speed: 30,
      lifetime_seconds: 2.0,
      hit_radius: 0.35,
    },
  },
  frost_nova: {
    spell_id: "frost_nova",
    display_name: "Frost Nova",
    description:
      "A ring of bitter cold bursts out from you, nipping everything within four blocks and slowing it to a crawl.",
    icon_path: "/spells/frost_nova.png",
    governing_stat: "frost_magic",
    skill_tree_id: "frost_magic",
    mana_cost: 30,
    cooldown_seconds: 1.0,
    recast_seconds: 8,
    effect: {
      kind: "area_strike",
      target: "caster",
      range: 0,
      radius: 4,
      damage: 12,
      effects: [{ effect_id: "chilled", duration_seconds: 4, magnitude: 0.6 }],
    },
  },
  ice_lance: {
    spell_id: "ice_lance",
    display_name: "Ice Lance",
    description:
      "Hurls a great spear of ice, slow but heavy: it strikes harder than anything else frost throws and leaves its target sluggish.",
    icon_path: "/spells/ice_lance.png",
    governing_stat: "frost_magic",
    skill_tree_id: "frost_magic",
    mana_cost: 40,
    cooldown_seconds: 1.6,
    effect: {
      kind: "projectile",
      projectile_type_id: "ice_shard",
      impact: {
        kind: "damage",
        amount: 40,
        effects: [{ effect_id: "chilled", duration_seconds: 3, magnitude: 0.45 }],
      },
      speed: 22,
      lifetime_seconds: 2.5,
      hit_radius: 0.5,
      scale: 1.8,
    },
  },
  glacial_prison: {
    spell_id: "glacial_prison",
    display_name: "Glacial Prison",
    description:
      "Encases whatever the shard strikes in ice, holding it fast for three and a half seconds.",
    icon_path: "/spells/glacial_prison.png",
    governing_stat: "frost_magic",
    skill_tree_id: "frost_magic",
    mana_cost: 40,
    cooldown_seconds: 1.0,
    recast_seconds: 10,
    effect: {
      kind: "projectile",
      projectile_type_id: "ice_shard",
      impact: {
        kind: "damage",
        amount: 10,
        effects: [{ effect_id: "bound", duration_seconds: 3.5 }],
      },
      speed: 26,
      lifetime_seconds: 2.0,
      hit_radius: 0.45,
      scale: 1.3,
    },
  },
  blizzard: {
    spell_id: "blizzard",
    display_name: "Blizzard",
    description:
      "Calls a howling storm of snow and ice down where you aim: everything within five and a half blocks is battered and frozen nearly still.",
    icon_path: "/spells/blizzard.png",
    governing_stat: "frost_magic",
    skill_tree_id: "frost_magic",
    mana_cost: 65,
    cooldown_seconds: 2.0,
    recast_seconds: 12,
    effect: {
      kind: "area_strike",
      target: "aim",
      range: 32,
      radius: 5.5,
      damage: 35,
      effects: [{ effect_id: "chilled", duration_seconds: 5, magnitude: 0.6 }],
    },
  },
  hailstorm: {
    spell_id: "hailstorm",
    display_name: "Hailstorm",
    description:
      "Hail as big as fists hammers down where you aim: a dozen hailstones fall one after another within four blocks of the spot, each numbing whatever it strikes.",
    icon_path: "/spells/hailstorm.png",
    governing_stat: "frost_magic",
    skill_tree_id: "frost_magic",
    mana_cost: 58,
    cooldown_seconds: 2.0,
    recast_seconds: 13,
    effect: {
      kind: "sky_barrage",
      range: 30,
      radius: 4,
      count: 12,
      height: 12,
      stagger_height: 8,
      projectile_type_id: "ice_shard",
      impact: {
        kind: "damage",
        amount: 10,
        effects: [{ effect_id: "chilled", duration_seconds: 2, magnitude: 0.4 }],
      },
      speed: 30,
      hit_radius: 0.4,
      scale: 0.8,
    },
  },
} as const satisfies Partial<Record<SpellId, SpellDefinition>>;
