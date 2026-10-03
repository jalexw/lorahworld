// penguin-mob-type.ts
//
// The penguin: a waddler of the frozen lands. It only ever spawns on ice,
// cold gravel shores and snow (`PENGUIN_SPAWN_TERRAIN` — the frozen
// ocean, the stony shores, the tundra, the taiga and the snowy peaks),
// waddling about and flapping its flippers. Hurt, it flees as fast as its
// short legs carry it — which is not fast: anyone walking catches it. It
// comes in two kinds, the golden-cheeked emperor and the orange-billed
// gentoo. Spread into the `MOB_TYPES` registry by `MobType.ts`.

import type { TerrainType } from "@/Terrain";
import { ANIMAL_BASE } from "./animal-base";
import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** How often a slain penguin drops a cut of meat (never more than one). */
export const PENGUIN_MEAT_DROP_CHANCE = 0.5 as const satisfies number;

/**
 * The ground penguins waddle on: the frozen sea's ice (where the wiki
 * quotes its share), the stony shores beside it and the snowfields.
 */
export const PENGUIN_SPAWN_TERRAIN = [
  "ICE",
  "GRAVEL",
  "SNOW",
] as const satisfies readonly TerrainType[];

/** The kinds of penguin, the first (the emperor) the default. */
export const PENGUIN_VARIANTS = [
  { variant_id: "emperor", display_name: "Emperor", spawn_weight: 3 },
  { variant_id: "gentoo", display_name: "Gentoo", spawn_weight: 2 },
] as const satisfies readonly IMobVariantDefinition[];
export type PenguinVariantId = (typeof PENGUIN_VARIANTS)[number]["variant_id"];

export const PENGUIN_MOB_TYPES = {
  penguin: {
    ...ANIMAL_BASE,
    mob_type_id: "penguin",
    display_name: "Penguin",
    max_health: 8,
    // The slowest flight of any animal: a walking player runs it down
    move_speed: 4.5,
    wander_speed: 0.7,
    wander_idle_chance: 0.45,
    // Its upright, egg-shaped body (the client's `PenguinModel` is drawn
    // to match)
    hit_radius: 0.3,
    hitbox_center_height: 0.38,
    // Only rolled on its own ground: on the ice a third of the daytime
    // roll, against the deer (2), the rabbits (3) and the bear (1)
    spawn_weight: 3,
    spawn_terrain: PENGUIN_SPAWN_TERRAIN,
    variants: PENGUIN_VARIANTS,
    loot: [{ item_type_id: "meat", chance: PENGUIN_MEAT_DROP_CHANCE }],
  },
} as const satisfies Record<string, MobTypeDefinition>;
