// animal-mob-types.ts
//
// The passive mobs: animals that graze the countryside by day and never
// attack. Hurt one and it bolts from whatever hurt it for `MOB_FLEE_SECONDS`
// (faster than a player walks, slower than one sprints), so hunting is a
// chase — or a job for a bow. Slain, they are the world's source of meat.
// Spread into the `MOB_TYPES` registry by `MobType.ts`.

import type { MobTypeDefinition } from "./MobTypeDefinition";

/** How much meat a slain deer drops (always at least one cut). */
export const DEER_MEAT_DROP_RANGE = [1, 3] as const satisfies readonly [
  number,
  number,
];
/** How often a slain rabbit drops a cut of meat (never more than one). */
export const RABBIT_MEAT_DROP_CHANCE = 0.6 as const satisfies number;

/** The fields every animal shares: no attack, no aggression, daylight spawns. */
const ANIMAL_BASE = {
  temperament: "passive",
  attack_damage: 0,
  attack_range: 0,
  // Never used — a passive mob never attacks — but kept positive so
  // anything dividing by it stays finite
  attack_cooldown_seconds: 1,
  aggro_radius: 0,
  spawns_in: "daylight",
} as const satisfies Partial<MobTypeDefinition>;

export const ANIMAL_MOB_TYPES = {
  deer: {
    ...ANIMAL_BASE,
    mob_type_id: "deer",
    display_name: "Deer",
    max_health: 20,
    // Outruns a walking player, never a sprinting one
    move_speed: 8,
    wander_speed: 1.3,
    wander_idle_chance: 0.45,
    hit_radius: 0.55,
    hitbox_center_height: 0.95,
    spawn_weight: 2,
    loot: [{ item_type_id: "meat", chance: 1, quantity: DEER_MEAT_DROP_RANGE }],
  },
  rabbit: {
    ...ANIMAL_BASE,
    mob_type_id: "rabbit",
    display_name: "Rabbit",
    max_health: 6,
    move_speed: 7,
    wander_speed: 1.2,
    wander_idle_chance: 0.55,
    hit_radius: 0.3,
    hitbox_center_height: 0.22,
    spawn_weight: 3,
    loot: [{ item_type_id: "meat", chance: RABBIT_MEAT_DROP_CHANCE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
