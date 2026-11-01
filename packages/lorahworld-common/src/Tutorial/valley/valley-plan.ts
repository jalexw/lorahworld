// valley-plan.ts
//
// The tutorial vale, laid out by hand: a deep valley running west to east,
// walled in by mountains, with a village along its floor. New characters
// arrive in the meadow at its head (west), by a pond; a dirt road leads
// east into the village — cottages, a log cabin, a barn, a wheat field and
// a pen round a square with a well —, on to the smithy's terrace (a walled
// platform two blocks up, reached by jumping up its steps), where the
// armoury stands beside the training yard and its dummies, and down off the
// terrace's far end to the rift at the foot of the mountains. All in world
// block cells (x east, z south); everything else about the valley — its
// ground, its blocks, its layout for the simulation — is worked out from
// this.

import type { PrefabId, PrefabRotation } from "@/Prefabs/PrefabType";
import type { BlockCellPosition } from "@/Blocks/Block";
import type { TutorialAreaId } from "../tutorial-areas";

/** A point of the valley's spine and how far its floor spreads either side there. */
export interface IValleySpinePoint {
  readonly x: number;
  readonly z: number;
  readonly half_width: number;
}

/**
 * The valley's spine, west to east: its floor is everything within the
 * half width (interpolated along each stretch) of the line through these,
 * its walls rise beyond.
 */
export const VALLEY_SPINE: readonly IValleySpinePoint[] = [
  { x: 6, z: 30, half_width: 9 },
  { x: 28, z: 30, half_width: 15 },
  { x: 62, z: 34, half_width: 17 },
  { x: 98, z: 31, half_width: 16 },
  { x: 128, z: 28, half_width: 9 },
];

/** How high the valley's walls rise above its floor, to the rim. */
export const VALLEY_RIM_HEIGHT = 24 as const satisfies number;
/** How far beyond the floor's edge the walls reach the rim. */
export const VALLEY_WALL_RUN = 16 as const satisfies number;
/** How many grassy ledges break the cliffs between the foothills and the rim. */
export const VALLEY_CLIFF_TERRACES = 5 as const satisfies number;
/** The grassy foothills at the walls' foot: how high they rise, and over how far. */
export const VALLEY_FOOTHILL_HEIGHT = 3 as const satisfies number;
export const VALLEY_FOOTHILL_RUN = 6 as const satisfies number;
/**
 * The crags crowning the rim: a ridge of rock this far beyond the floor's
 * edge (from, to), on the level ground at the top of the walls and set back
 * from their edge, so the rim's lip hides them from the valley floor — what
 * keeps everyone in the vale (smooth ground can be climbed, a crag cannot).
 */
export const VALLEY_CRAG_BAND: readonly [from: number, to: number] = [20, 22];
/** How high the crags stand above the rim (inclusive range). */
export const VALLEY_CRAG_HEIGHT: readonly [min: number, max: number] = [4, 7];
/** The rim's ground stays level this far out, so the crags stand on flat ground. */
export const VALLEY_RIM_FLAT_TO = 24 as const satisfies number;

/** A level circle of ground at a whole block's height (a plaza, a pond's bed is not one). */
export interface IValleyPad {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly y: number;
}

/** A level rectangle of ground (cells, inclusive) at a whole block's height. */
export interface IValleyRect {
  readonly min_x: number;
  readonly min_z: number;
  readonly max_x: number;
  readonly max_z: number;
}

/** The arrival meadow's plaza, where new characters appear. */
export const VALLEY_SPAWN_PLAZA: IValleyPad = { x: 24, z: 30, radius: 4, y: 0 };
/** The cells new characters arrive (and respawn) on. */
export const VALLEY_ENTRY_CELLS: readonly BlockCellPosition[] = [23, 24, 25].flatMap((x) =>
  [29, 30, 31].map((z): BlockCellPosition => [x, 0, z]),
);

/** The pond in the meadow, north of the road: a bowl below the water. */
export const VALLEY_POND = { x: 34, z: 21, radius: 5, depth: 1.8 } as const;
/** The pond's surface (below the valley floor, so the floor stays dry grass). */
export const VALLEY_WATER_LEVEL = -0.6 as const satisfies number;

/** The village square, round the well. */
export const VALLEY_SQUARE: IValleyPad = { x: 62, z: 34, radius: 7, y: 0 };

/** The road, west to east: from the meadow through the square to the terrace's steps, and on from its far end to the rift. */
export const VALLEY_ROADS: readonly (readonly [x: number, z: number])[][] = [
  [
    [18, 30],
    [40, 31],
    [58, 34],
    [66, 34],
    [82, 36],
  ],
  [
    [114, 31],
    [125, 28],
  ],
];
/** How far either side of its line the road runs. */
export const VALLEY_ROAD_HALF_WIDTH = 1.25 as const satisfies number;

/** A prefab of the village, as placed. */
export interface IValleyBuilding {
  readonly prefab_id: PrefabId;
  readonly x: number;
  readonly z: number;
  readonly rotation: PrefabRotation;
}

/** The village (on the valley floor, at its level) and the armoury (on the terrace). */
export const VALLEY_BUILDINGS: readonly IValleyBuilding[] = [
  { prefab_id: "water_well", x: 62, z: 34, rotation: 0 },
  { prefab_id: "cottage", x: 47, z: 21, rotation: 0 },
  { prefab_id: "log_cabin", x: 71, z: 23, rotation: 0 },
  { prefab_id: "cottage", x: 52, z: 45, rotation: 2 },
  { prefab_id: "barn", x: 75, z: 45, rotation: 2 },
  { prefab_id: "wheat_field", x: 36, z: 42, rotation: 0 },
  { prefab_id: "animal_pen", x: 21, z: 42, rotation: 0 },
  { prefab_id: "watchtower", x: 117, z: 21, rotation: 0 },
];

/**
 * The smithy's terrace: a platform `height` blocks up, its rim a retaining
 * wall too tall to climb but for the steps at its west end — the cells of
 * the rectangle's edge are the wall, the rest its grassy top.
 */
export const VALLEY_TERRACE = {
  min_x: 84,
  min_z: 23,
  max_x: 112,
  max_z: 39,
  height: 2,
} as const;

/** The steps up onto the terrace: a block one high before its west wall. */
export const VALLEY_TERRACE_STEPS: readonly BlockCellPosition[] = [35, 36, 37].map(
  (z): BlockCellPosition => [VALLEY_TERRACE.min_x - 1, 0, z],
);

/** The armoury, on the terrace, its door facing south. */
export const VALLEY_ARMOURY: IValleyBuilding = { prefab_id: "stone_house", x: 92, z: 28, rotation: 0 };

/** The training yard's fence (a ring of cells) and the gap in its west side. */
export const VALLEY_TRAINING_YARD = {
  min_x: 101,
  min_z: 25,
  max_x: 111,
  max_z: 37,
  gate_min_z: 30,
  gate_max_z: 32,
} as const;

/** The training dummies' posts (on the terrace). */
export const VALLEY_DUMMY_POSTS: readonly BlockCellPosition[] = [
  [104, VALLEY_TERRACE.height, 28],
  [108, VALLEY_TERRACE.height, 28],
  [104, VALLEY_TERRACE.height, 34],
  [108, VALLEY_TERRACE.height, 34],
];

/** The plaza at the valley's end the rift stands on. */
export const VALLEY_RIFT_PLAZA: IValleyPad = { x: 126, z: 28, radius: 5, y: 0 };

/**
 * The rift's arch: its anchor (the rift's bottom cell at its north end),
 * spanning z — so the road walks straight through it, heading east.
 */
export const VALLEY_RIFT_ANCHOR: BlockCellPosition = [126, 0, 27];

/** Campfires lighting the village and the way through the night. */
export const VALLEY_CAMPFIRES: readonly BlockCellPosition[] = [
  [20, 0, 26],
  [56, 0, 29],
  [68, 0, 39],
  [86, VALLEY_TERRACE.height, 25],
  [99, VALLEY_TERRACE.height, 37],
  [122, 0, 24],
  [122, 0, 32],
];

/** The armoury's crafting stations, by its door. */
export const VALLEY_STATIONS: readonly { block_type: "WORKBENCH" | "ALCHEMY_TABLE"; cell: BlockCellPosition }[] = [
  { block_type: "WORKBENCH", cell: [97, VALLEY_TERRACE.height, 34] },
  { block_type: "ALCHEMY_TABLE", cell: [98, VALLEY_TERRACE.height, 34] },
];

/**
 * The stretches of the course a tutorial step asks a player to reach (x /
 * z, cells inclusive): the village square, the top of the terrace's steps,
 * and the armoury's door.
 */
export const VALLEY_AREAS: Readonly<Record<TutorialAreaId, IValleyRect>> = {
  village_square: { min_x: 55, min_z: 27, max_x: 69, max_z: 41 },
  terrace: { min_x: 85, min_z: 24, max_x: 88, max_z: 38 },
  armoury: { min_x: 89, min_z: 33, max_x: 100, max_z: 38 },
};
