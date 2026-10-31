// training-dummy-mob-type.ts
//
// The training dummy: a straw-stuffed sack on a stake, posted in the
// tutorial vale's training yard (see `@/Tutorial`) for new characters to
// try their weapons on. It never moves — not to wander, flee or be knocked
// back (`stationary`) — never fights back, and drops nothing; the tutorial
// stands a fresh one back up on its post a few seconds after one is
// knocked down. Never a random spawn (`spawn_weight` 0). Spread into the
// `MOB_TYPES` registry by `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/**
 * Its bulk, from the stake in the ground to the top of its sack head —
 * the client's `TrainingDummyModel` is drawn to match.
 */
export const TRAINING_DUMMY_HIT_RADIUS = 0.45 as const satisfies number;
export const TRAINING_DUMMY_HITBOX_CENTER_HEIGHT = 1.0 as const satisfies number;

export const TRAINING_DUMMY_MOB_TYPES = {
  training_dummy: {
    mob_type_id: "training_dummy",
    display_name: "Training Dummy",
    // Never attacks, and pays players no mind
    temperament: "passive",
    // A few swings of a sword, a couple of arrows or fireballs
    max_health: 24,
    move_speed: 0,
    wander_speed: 0,
    wander_idle_chance: 1,
    attack_damage: 0,
    attack_range: 0,
    attack_cooldown_seconds: 1,
    aggro_radius: 0,
    hit_radius: TRAINING_DUMMY_HIT_RADIUS,
    hitbox_center_height: TRAINING_DUMMY_HITBOX_CENTER_HEIGHT,
    // Only ever posted by the tutorial
    spawn_weight: 0,
    spawns_in: "daylight",
    stationary: true,
  },
} as const satisfies Record<string, MobTypeDefinition>;
