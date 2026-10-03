// skeleton-mob-type.ts
//
// The skeleton: the restless bones of the long dead, rattling out of the
// dark to hunt the living — as common as a goblin after nightfall, and the
// rank and file of a barrow. A plain melee brawler, a little sturdier than
// a goblin but no faster; some still carry a few arrows from the quiver
// they were buried with. Spread into the `MOB_TYPES` registry by
// `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How often a slain skeleton drops a few arrows, and how many. */
export const SKELETON_ARROW_DROP_CHANCE = 0.5 as const satisfies number;
export const SKELETON_ARROW_DROP_RANGE = [1, 3] as const satisfies readonly [
  number,
  number,
];

/**
 * Its bulk, from the feet to the crown of the skull (the client's
 * `SkeletonModel` is drawn to match): a narrow target, but a tall one.
 */
export const SKELETON_HIT_RADIUS = 0.45 as const satisfies number;
export const SKELETON_HITBOX_CENTER_HEIGHT = 0.95 as const satisfies number;

export const SKELETON_MOB_TYPES = {
  skeleton: {
    mob_type_id: "skeleton",
    display_name: "Skeleton",
    temperament: "hostile",
    max_health: 28,
    move_speed: 4.2,
    wander_speed: 1.6,
    wander_idle_chance: 0,
    attack_damage: 8,
    attack_range: 1.8,
    attack_cooldown_seconds: 1.1,
    aggro_radius: 13,
    hit_radius: SKELETON_HIT_RADIUS,
    hitbox_center_height: SKELETON_HITBOX_CENTER_HEIGHT,
    // As common in the dark as a goblin
    spawn_weight: 4,
    spawns_in: "darkness",
    loot: [
      {
        item_type_id: "arrow",
        chance: SKELETON_ARROW_DROP_CHANCE,
        quantity: SKELETON_ARROW_DROP_RANGE,
      },
    ],
  },
} as const satisfies Record<string, MobTypeDefinition>;
