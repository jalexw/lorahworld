// dread-knight-mob-type.ts
//
// The dread knight: an empty suit of black plate, bound by the Demon King
// to guard his gates and his throne, a slit of hellfire for a face and a
// greatsword in its gauntlets. Slow and heavy — walk away from one if you
// must — but it takes a deal of hacking apart and its blade bites deep.
// Only ever found in the Demon King's Castle (`spawn_weight` 0). Now and
// then its sword survives it. Spread into the `MOB_TYPES` registry by
// `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How often a slain dread knight leaves its sword behind. */
export const DREAD_KNIGHT_IRON_SWORD_DROP_CHANCE = 0.15 as const satisfies number;

/**
 * Its bulk, from its sabatons to its helm's horns (the client's
 * `DreadKnightModel` is drawn to match): a tall man's height in armour.
 */
export const DREAD_KNIGHT_HIT_RADIUS = 0.55 as const satisfies number;
export const DREAD_KNIGHT_HITBOX_CENTER_HEIGHT = 1.05 as const satisfies number;

export const DREAD_KNIGHT_MOB_TYPES = {
  dread_knight: {
    mob_type_id: "dread_knight",
    display_name: "Dread Knight",
    temperament: "hostile",
    max_health: 85,
    // A walking player outpaces it
    move_speed: 3.8,
    wander_speed: 1.2,
    // Standing its watch more than walking it
    wander_idle_chance: 0.5,
    attack_damage: 15,
    attack_range: 2.2,
    attack_cooldown_seconds: 1.5,
    aggro_radius: 12,
    hit_radius: DREAD_KNIGHT_HIT_RADIUS,
    hitbox_center_height: DREAD_KNIGHT_HITBOX_CENTER_HEIGHT,
    // Never a random spawn: the knights keep the Demon King's Castle
    spawn_weight: 0,
    spawns_in: "darkness",
    loot: [{ item_type_id: "iron_sword", chance: DREAD_KNIGHT_IRON_SWORD_DROP_CHANCE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
