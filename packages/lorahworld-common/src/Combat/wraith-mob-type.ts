// wraith-mob-type.ts
//
// The wraith: a hooded shade that drifts through the barrows, never
// touching the ground, and hurls howling gusts of grave-cold wind at the
// living from across the hall — backing away from anyone who closes in,
// like the evil wizard. Only ever found in dungeons (`spawn_weight` 0).
// Now and then one leaves behind the wind staff it was bound to. Spread
// into the `MOB_TYPES` registry by `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How often a slain wraith drops a wind staff. */
export const WRAITH_WIND_STAFF_DROP_CHANCE = 0.08 as const satisfies number;

/** How often a slain wraith drops a gale wand. */
export const WRAITH_GALE_WAND_DROP_CHANCE = 0.06 as const satisfies number;

/**
 * Its bulk, from the hem of its robe (hovering above the ground) to its
 * hood, and the height its gusts leave from — the client's `WraithModel`
 * is drawn to match.
 */
export const WRAITH_HIT_RADIUS = 0.5 as const satisfies number;
export const WRAITH_HITBOX_CENTER_HEIGHT = 1.15 as const satisfies number;
export const WRAITH_CAST_HEIGHT = 1.35 as const satisfies number;

export const WRAITH_MOB_TYPES = {
  wraith: {
    mob_type_id: "wraith",
    display_name: "Wraith",
    temperament: "hostile",
    max_health: 38,
    move_speed: 4.4,
    wander_speed: 1.6,
    wander_idle_chance: 0,
    // The damage its gusts carry (unscaled by any stat)
    attack_damage: 10,
    // How far it will hurl a gust
    attack_range: 14,
    attack_cooldown_seconds: 1.7,
    aggro_radius: 16,
    hit_radius: WRAITH_HIT_RADIUS,
    hitbox_center_height: WRAITH_HITBOX_CENTER_HEIGHT,
    // Never a random spawn: wraiths haunt the dungeons
    spawn_weight: 0,
    spawns_in: "darkness",
    ranged_attack: {
      spell_id: "wind_gust",
      cast_height: WRAITH_CAST_HEIGHT,
      keep_distance: 5,
    },
    loot: [
      { item_type_id: "wind_staff", chance: WRAITH_WIND_STAFF_DROP_CHANCE },
      { item_type_id: "gale_wand", chance: WRAITH_GALE_WAND_DROP_CHANCE },
    ],
  },
} as const satisfies Record<string, MobTypeDefinition>;
