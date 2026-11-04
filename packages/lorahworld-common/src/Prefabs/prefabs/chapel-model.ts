// chapel-model.ts
//
// The chapel, layer by layer (see `../voxel-model.ts`): a little stone
// church seven blocks wide and eleven long on a cobblestone footing, its
// walls of stone bricks four blocks high under a steep roof of stone stairs
// sloping east and west to a brick ridge, the gables filled. Tall glazed
// windows run down both sides and one looks out behind the altar. Inside,
// on oak boards, a woven runner leads up the aisle between three rows of
// oak pews — stairs facing the altar, their backs to the door — to the
// altar of stone bricks with candles on it, bookshelves and flower pots
// either side. Over the door end a little open belfry stands on the ridge,
// a lantern hanging in it for a bell, under a stone spire with a post at
// its tip. The door is in the middle of the south gable, up a stone step
// between two lanterns and roses. Columns run west to east (x - 3 ..
// x + 3), rows north to south (the walls z - 5 .. z + 5, the step z + 6).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A layer of the roof: its two slopes and, at either end, the gable between them. */
function roofLayer(slopes: string, gable: string): string[] {
  return [gable, ...repeat(slopes, 9), gable, EMPTY_ROW];
}

/** A layer of the belfry over the door end, on the ridge: rows 8 to 10. */
function belfryLayer(rows: [string, string, string], ridge: string = EMPTY_ROW): string[] {
  return [...repeat(ridge, 8), ...rows, EMPTY_ROW];
}

/** The nave's walls at window height: glazed at the sides, every other row. */
const WINDOWED_WALLS: string[] = [
  "B.....B",
  "B.....B",
  "W.....E",
  "B.....B",
  "W.....E",
  "B.....B",
  "W.....E",
  "B.....B",
  "B.....B",
];

export const CHAPEL_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    B: { block_type: "STONE_BRICKS" },
    "<": { block_type: "STONE_STAIRS", facing: "west" },
    ">": { block_type: "STONE_STAIRS", facing: "east" },
    "^": { block_type: "STONE_STAIRS", facing: "north" },
    v: { block_type: "STONE_STAIRS", facing: "south" },
    q: { block_type: "OAK_STAIRS", facing: "north" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    k: { block_type: "BOOKSHELF" },
    l: { block_type: "LANTERN" },
    c: { block_type: "CANDLES" },
    p: { block_type: "FLOWER_POT" },
    r: { block_type: "WOVEN_RUG" },
    o: { block_type: "ROSE" },
    f: { block_type: "OAK_FENCE" },
  },
  layers: [
    // The floor: oak boards inside a cobblestone footing, and the step
    // before the door between its lanterns and roses
    ["CCCCCCC", ...repeat("CPPPPPC", 9), "CCCCCCC", "o.lvl.o"],
    // The walls, the altar and its bookshelves and pots, the pews either
    // side of the runner up the aisle, the door
    [
      "BBBBBBB",
      "BpkBkpB",
      "B..r..B",
      "B..r..B",
      "BqqrqqB",
      "B..r..B",
      "BqqrqqB",
      "B..r..B",
      "BqqrqqB",
      "B..r..B",
      "BBB.BBB",
      EMPTY_ROW,
    ],
    // ...the windows, two blocks tall, and the candles on the altar
    ["BBBNBBB", "B..c..B", ...WINDOWED_WALLS.slice(1), "BBB.BBB", EMPTY_ROW],
    ["BBBNBBB", ...WINDOWED_WALLS, "BBB.BBB", EMPTY_ROW],
    // The wall's top course, over the door
    ["BBBBBBB", ...repeat("B.....B", 9), "BBBBBBB", EMPTY_ROW],
    // The roof, a course of stairs in from the eaves each layer, the
    // gables filled between
    roofLayer("<.....>", "<BBBBB>"),
    roofLayer(".<...>.", ".<BBB>."),
    roofLayer("..<.>..", "..<B>.."),
    // The ridge, and the belfry's floor on it over the door end
    belfryLayer(["..BBB..", "..BBB..", "..BBB.."], "...B..."),
    // The belfry's pillars, the lantern hanging between them
    belfryLayer(["..B.B..", "...l...", "..B.B.."]),
    belfryLayer(["..B.B..", EMPTY_ROW, "..B.B.."]),
    // ...its roof, the spire and the post at its tip
    belfryLayer(["..B^B..", "..<B>..", "..BvB.."]),
    belfryLayer([EMPTY_ROW, "...B...", EMPTY_ROW]),
    belfryLayer([EMPTY_ROW, "...f...", EMPTY_ROW]),
  ],
  // Over the middle of the nave, not of the step before it
  origin: [3, 5],
};
