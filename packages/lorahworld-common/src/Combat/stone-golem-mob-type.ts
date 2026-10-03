// stone-golem-mob-type.ts
//
// The stone golem: a hulk of rune-carved masonry set to guard the deep
// halls. Slow — anyone can walk away from one — but it takes a great deal
// of breaking, and a blow from its fists is the hardest in the world. Only
// ever found in dungeons (`spawn_weight` 0); the Golem Forge is full of
// them. Broken, it leaves a heap of stone. Spread into the `MOB_TYPES`
// registry by `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How much stone a broken golem leaves behind. */
export const STONE_GOLEM_STONE_DROP_RANGE = [2, 5] as const satisfies readonly [
  number,
  number,
];

/**
 * Its bulk, from the feet to the top of its shoulders (the client's
 * `StoneGolemModel` is drawn to match): the biggest target there is.
 */
export const STONE_GOLEM_HIT_RADIUS = 1 as const satisfies number;
export const STONE_GOLEM_HITBOX_CENTER_HEIGHT = 1.25 as const satisfies number;

export const STONE_GOLEM_MOB_TYPES = {
  stone_golem: {
    mob_type_id: "stone_golem",
    display_name: "Stone Golem",
    temperament: "hostile",
    max_health: 140,
    // Slower than anyone walks
    move_speed: 2.8,
    wander_speed: 1,
    // Stands still as a statue between its rounds
    wander_idle_chance: 0.5,
    attack_damage: 22,
    attack_range: 2.4,
    attack_cooldown_seconds: 2.4,
    aggro_radius: 10,
    hit_radius: STONE_GOLEM_HIT_RADIUS,
    hitbox_center_height: STONE_GOLEM_HITBOX_CENTER_HEIGHT,
    // Never a random spawn: golems only stand guard in dungeons
    spawn_weight: 0,
    spawns_in: "darkness",
    loot: [
      {
        item_type_id: "stone_block",
        chance: 1,
        quantity: STONE_GOLEM_STONE_DROP_RANGE,
      },
    ],
  },
} as const satisfies Record<string, MobTypeDefinition>;
