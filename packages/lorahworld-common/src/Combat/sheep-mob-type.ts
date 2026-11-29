// sheep-mob-type.ts
//
// The sheep: a flock animal of the green lands. It only ever spawns on
// grass (`SHEEP_SPAWN_TERRAIN` — the plains, the forests, the cherry
// groves and the jungle), where it is as common as the rabbits. Placid and
// forever grazing, it bolts like any animal when hurt, but slower than a
// player walks, so it is the easiest meat there is to catch. Its fleece
// comes in four colours, and is sheared for wool (`SHEEP_FLEECE`, see
// `mob-fleece.ts`): it grows back in a few minutes, and a sheep slain
// unshorn sheds a little of it. Spread into the `MOB_TYPES` registry by
// `MobType.ts`.

import type { TerrainType } from "@/Terrain";
import { ANIMAL_BASE } from "./animal-base";
import type { IMobFleeceDefinition } from "./mob-fleece";
import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** How much meat a slain sheep drops (always at least one cut). */
export const SHEEP_MEAT_DROP_RANGE = [1, 2] as const satisfies readonly [
  number,
  number,
];

/**
 * A sheep's fleece: one shearing gives one to three wool and it grows back
 * in four minutes; slain unshorn, a sheep sheds one or two.
 */
export const SHEEP_FLEECE = {
  item_type_id: "wool",
  shear_quantity: [1, 3],
  slain_quantity: [1, 2],
  regrow_seconds: 240,
} as const satisfies IMobFleeceDefinition;

/** The ground sheep graze: the green grass of the temperate lands. */
export const SHEEP_SPAWN_TERRAIN = ["GRASS"] as const satisfies readonly TerrainType[];

/**
 * The fleeces a sheep comes in, the first (white) the default; now and
 * then a grey or a brown one, and rarely the black sheep of the flock.
 */
export const SHEEP_VARIANTS = [
  { variant_id: "white", display_name: "White", spawn_weight: 8 },
  { variant_id: "grey", display_name: "Grey", spawn_weight: 2 },
  { variant_id: "brown", display_name: "Brown", spawn_weight: 2 },
  { variant_id: "black", display_name: "Black", spawn_weight: 1 },
] as const satisfies readonly IMobVariantDefinition[];
export type SheepVariantId = (typeof SHEEP_VARIANTS)[number]["variant_id"];

export const SHEEP_MOB_TYPES = {
  sheep: {
    ...ANIMAL_BASE,
    mob_type_id: "sheep",
    display_name: "Sheep",
    max_health: 14,
    // A placid trot: a walking player gains on it
    move_speed: 6,
    wander_speed: 0.9,
    // Head down in the grass more often than not
    wander_idle_chance: 0.65,
    // Its woolly barrel, from the hooves to the top of the fleece (the
    // client's `SheepModel` is drawn to match)
    hit_radius: 0.5,
    hitbox_center_height: 0.6,
    // Only rolled on grass, where it is as common as the rabbits (3)
    spawn_weight: 3,
    spawn_terrain: SHEEP_SPAWN_TERRAIN,
    variants: SHEEP_VARIANTS,
    loot: [{ item_type_id: "meat", chance: 1, quantity: SHEEP_MEAT_DROP_RANGE }],
    fleece: SHEEP_FLEECE,
  },
} as const satisfies Record<string, MobTypeDefinition>;
