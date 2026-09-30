// animal-mob-types.ts
//
// The passive mobs: animals that graze the countryside by day and never
// attack. Hurt one and it bolts from whatever hurt it for `MOB_FLEE_SECONDS`
// (faster than a player walks, slower than one sprints), so hunting is a
// chase — or a job for a bow. Slain, they are the world's source of meat.
// Deer and rabbits roam anywhere; wild turkeys only forage the autumn
// forests (`spawn_terrain`). Spread into the `MOB_TYPES` registry by
// `MobType.ts`. (The bear is an
// animal too, but no prey: it has its own file, `bear-mob-type.ts`.)

import type { TerrainType } from "@/Terrain";
import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** How much meat a slain deer drops (always at least one cut). */
export const DEER_MEAT_DROP_RANGE = [1, 3] as const satisfies readonly [
  number,
  number,
];
/** How often a slain rabbit drops a cut of meat (never more than one). */
export const RABBIT_MEAT_DROP_CHANCE = 0.6 as const satisfies number;

/**
 * The deer's size: the client draws its model this many times as big as
 * the model's own measurements, and its hitbox below is scaled by the same
 * factor, so the two never disagree.
 */
export const DEER_BODY_SCALE = 1.6 as const satisfies number;

/** The coats a rabbit comes in, the first (the wild brown) the default. */
export const RABBIT_VARIANTS = [
  { variant_id: "brown", display_name: "Brown", spawn_weight: 6 },
  { variant_id: "grey", display_name: "Grey", spawn_weight: 3 },
  { variant_id: "black", display_name: "Black", spawn_weight: 1 },
  { variant_id: "white", display_name: "White", spawn_weight: 1 },
] as const satisfies readonly IMobVariantDefinition[];
export type RabbitVariantId = (typeof RABBIT_VARIANTS)[number]["variant_id"];

/** How much meat a slain turkey drops (always at least one cut). */
export const TURKEY_MEAT_DROP_RANGE = [1, 2] as const satisfies readonly [
  number,
  number,
];

/**
 * The ground wild turkeys forage on: the fallen leaves of the autumn
 * forests. The ambient spawner only rolls a turkey for a spot on it.
 */
export const TURKEY_SPAWN_TERRAIN = ["AUTUMN_GRASS"] as const satisfies readonly TerrainType[];

/**
 * The plumage a turkey comes in, the first (the wild bronze) the default;
 * now and then a slate-blue one, and rarely a white.
 */
export const TURKEY_VARIANTS = [
  { variant_id: "bronze", display_name: "Bronze", spawn_weight: 6 },
  { variant_id: "slate", display_name: "Slate", spawn_weight: 2 },
  { variant_id: "white", display_name: "White", spawn_weight: 1 },
] as const satisfies readonly IMobVariantDefinition[];
export type TurkeyVariantId = (typeof TURKEY_VARIANTS)[number]["variant_id"];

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
    // The model's barrel at its drawn size, scaled up with the model
    hit_radius: 0.55 * DEER_BODY_SCALE,
    hitbox_center_height: 0.95 * DEER_BODY_SCALE,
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
    variants: RABBIT_VARIANTS,
    loot: [{ item_type_id: "meat", chance: RABBIT_MEAT_DROP_CHANCE }],
  },
  turkey: {
    ...ANIMAL_BASE,
    mob_type_id: "turkey",
    display_name: "Turkey",
    max_health: 12,
    // Scurries off at a walking player's pace: a sprint catches it
    move_speed: 6.5,
    wander_speed: 1,
    // Forever stopping to peck at the leaf litter
    wander_idle_chance: 0.6,
    // Its plump body, from the feet to the top of the back (the client's
    // `TurkeyModel` is drawn to match)
    hit_radius: 0.4,
    hitbox_center_height: 0.45,
    // Only rolled on its own ground, where it is the commonest animal: in
    // an autumn forest it outnumbers the deer (2) and the rabbits (3)
    spawn_weight: 4,
    spawn_terrain: TURKEY_SPAWN_TERRAIN,
    variants: TURKEY_VARIANTS,
    loot: [{ item_type_id: "meat", chance: 1, quantity: TURKEY_MEAT_DROP_RANGE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
