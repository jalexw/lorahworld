// spider-mob-types.ts
//
// The spiders. The cave spider skitters out of the dark on eight legs —
// fragile, but quicker than a walking player and quick to bite again, so
// it is best met with a blade rather than outrun. The broodmother is the
// same beast grown huge in the deepest warrens: a dungeon's boss, never a
// random spawn (`spawn_weight` 0). Both share one client model, the
// broodmother drawn `BROODMOTHER_BODY_SCALE` times as big — and her hitbox
// scaled by the same constant, so the two never disagree. Spread into the
// `MOB_TYPES` registry by `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** A cave spider's bulk, low and wide (the client's `SpiderModel` matches). */
export const CAVE_SPIDER_HIT_RADIUS = 0.55 as const satisfies number;
export const CAVE_SPIDER_HITBOX_CENTER_HEIGHT = 0.35 as const satisfies number;

/** How many times a cave spider's size the broodmother is drawn (and hit). */
export const BROODMOTHER_BODY_SCALE = 2.2 as const satisfies number;

export const SPIDER_MOB_TYPES = {
  cave_spider: {
    mob_type_id: "cave_spider",
    display_name: "Cave Spider",
    temperament: "hostile",
    max_health: 16,
    // A shade quicker than a walking player; a sprint gets away
    move_speed: 6.8,
    wander_speed: 2.2,
    // Freezes now and then, as spiders do
    wander_idle_chance: 0.3,
    attack_damage: 5,
    attack_range: 1.4,
    attack_cooldown_seconds: 0.7,
    aggro_radius: 12,
    hit_radius: CAVE_SPIDER_HIT_RADIUS,
    hitbox_center_height: CAVE_SPIDER_HITBOX_CENTER_HEIGHT,
    spawn_weight: 3,
    spawns_in: "darkness",
  },
  broodmother: {
    mob_type_id: "broodmother",
    display_name: "Broodmother",
    temperament: "hostile",
    max_health: 95,
    move_speed: 5,
    wander_speed: 1.4,
    wander_idle_chance: 0.3,
    attack_damage: 14,
    // Long legs, a long reach
    attack_range: 2.4,
    attack_cooldown_seconds: 1.3,
    aggro_radius: 14,
    hit_radius: CAVE_SPIDER_HIT_RADIUS * BROODMOTHER_BODY_SCALE,
    hitbox_center_height: CAVE_SPIDER_HITBOX_CENTER_HEIGHT * BROODMOTHER_BODY_SCALE,
    // Never a random spawn: she waits at the heart of the spider warrens
    spawn_weight: 0,
    // Were she ever rolled, she would be a creature of the dark
    spawns_in: "darkness",
  },
} as const satisfies Record<string, MobTypeDefinition>;
