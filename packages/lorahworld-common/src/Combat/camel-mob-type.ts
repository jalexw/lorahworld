// camel-mob-type.ts
//
// The camel: the great beast of the dry lands. It only ever spawns on sand
// and sun-scorched grass (`CAMEL_SPAWN_TERRAIN` — the deserts, the beaches
// and the savanna), where it ambles along in a rolling pace and stands
// chewing its cud. The biggest of the grazing animals: tall, hardy, and
// quicker than a player walks once it bolts. Slain, it drops plenty of
// meat. Its coat comes in three shades. Spread into the `MOB_TYPES`
// registry by `MobType.ts`.

import type { TerrainType } from "@/Terrain";
import { ANIMAL_BASE } from "./animal-base";
import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** How much meat a slain camel drops. */
export const CAMEL_MEAT_DROP_RANGE = [2, 3] as const satisfies readonly [
  number,
  number,
];

/**
 * The ground camels roam: the sand of the deserts and beaches (where the
 * wiki quotes its share) and the savanna's dry grass.
 */
export const CAMEL_SPAWN_TERRAIN = [
  "SAND",
  "DRY_GRASS",
] as const satisfies readonly TerrainType[];

/** The coats a camel comes in, the first (tan) the default. */
export const CAMEL_VARIANTS = [
  { variant_id: "tan", display_name: "Tan", spawn_weight: 6 },
  { variant_id: "brown", display_name: "Brown", spawn_weight: 3 },
  { variant_id: "white", display_name: "White", spawn_weight: 1 },
] as const satisfies readonly IMobVariantDefinition[];
export type CamelVariantId = (typeof CAMEL_VARIANTS)[number]["variant_id"];

export const CAMEL_MOB_TYPES = {
  camel: {
    ...ANIMAL_BASE,
    mob_type_id: "camel",
    display_name: "Camel",
    max_health: 28,
    // Outruns a walking player once it bolts, never a sprinting one
    move_speed: 7,
    wander_speed: 1.1,
    wander_idle_chance: 0.5,
    // Its body high on its long legs, hump and all (the client's
    // `CamelModel` is drawn to match)
    hit_radius: 0.8,
    hitbox_center_height: 1.35,
    // Only rolled on its own ground: on sand a quarter of the daytime
    // roll, against the deer (2), the rabbits (3) and the bear (1)
    spawn_weight: 2,
    spawn_terrain: CAMEL_SPAWN_TERRAIN,
    variants: CAMEL_VARIANTS,
    loot: [{ item_type_id: "meat", chance: 1, quantity: CAMEL_MEAT_DROP_RANGE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
