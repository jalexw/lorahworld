// mountain-goat-mob-type.ts
//
// The mountain goat: a sure-footed climber of the high and cold lands. It
// only ever spawns on bare stone and snow (`MOUNTAIN_GOAT_SPAWN_TERRAIN` —
// the mountains and snowy peaks, the tundra and the taiga), where it
// bounds about the crags and stands chewing, looking about it. Hurt, it
// springs away quicker than a player walks. Its shaggy coat comes in four
// shades. Spread into the `MOB_TYPES` registry by `MobType.ts`.

import type { TerrainType } from "@/Terrain";
import { ANIMAL_BASE } from "./animal-base";
import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** How much meat a slain mountain goat drops (always at least one cut). */
export const MOUNTAIN_GOAT_MEAT_DROP_RANGE = [1, 2] as const satisfies readonly [
  number,
  number,
];

/**
 * The ground mountain goats roam: the bare stone of the mountains, and the
 * snow of the peaks and the cold lands below them. The first is where the
 * wiki quotes its share.
 */
export const MOUNTAIN_GOAT_SPAWN_TERRAIN = [
  "STONE",
  "SNOW",
] as const satisfies readonly TerrainType[];

/**
 * The coats a mountain goat comes in, the first (the shaggy white of the
 * peaks) the default.
 */
export const MOUNTAIN_GOAT_VARIANTS = [
  { variant_id: "white", display_name: "White", spawn_weight: 6 },
  { variant_id: "grey", display_name: "Grey", spawn_weight: 2 },
  { variant_id: "brown", display_name: "Brown", spawn_weight: 2 },
  { variant_id: "black", display_name: "Black", spawn_weight: 1 },
] as const satisfies readonly IMobVariantDefinition[];
export type MountainGoatVariantId =
  (typeof MOUNTAIN_GOAT_VARIANTS)[number]["variant_id"];

export const MOUNTAIN_GOAT_MOB_TYPES = {
  mountain_goat: {
    ...ANIMAL_BASE,
    mob_type_id: "mountain_goat",
    display_name: "Mountain Goat",
    max_health: 16,
    // Springs off quicker than a player walks; a sprint still catches it
    move_speed: 7.5,
    wander_speed: 1.2,
    wander_idle_chance: 0.5,
    // Its stocky body, from the hooves to the shoulders (the client's
    // `MountainGoatModel` is drawn to match)
    hit_radius: 0.45,
    hitbox_center_height: 0.65,
    // Only rolled on its own ground: on bare stone a third of the daytime
    // roll, against the deer (2), the rabbits (3) and the bear (1)
    spawn_weight: 3,
    spawn_terrain: MOUNTAIN_GOAT_SPAWN_TERRAIN,
    variants: MOUNTAIN_GOAT_VARIANTS,
    loot: [
      { item_type_id: "meat", chance: 1, quantity: MOUNTAIN_GOAT_MEAT_DROP_RANGE },
    ],
  },
} as const satisfies Record<string, MobTypeDefinition>;
