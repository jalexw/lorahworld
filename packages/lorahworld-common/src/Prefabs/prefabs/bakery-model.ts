// bakery-model.ts
//
// The bakery, layer by layer (see `../voxel-model.ts`): a shop nine blocks
// by seven, its lower walls and its oven of clay brick, whitewashed plaster
// above under a band of timber framing, and a roof of oak stairs, shingled
// brown, sloping to the street and the yard and overhanging all round. The
// door is in the middle of the south front, up a stone step between two
// lanterns, with a wide shop window two blocks tall either side, flower
// pots before them on cherry window boxes, under an awning striped in
// cherry and birch boards on slender posts. Inside, on birch boards, the
// counter faces the door — oak tables between two barrels, a basket of
// loaves on one and candles on the other —; behind it the baker works at a
// great brick oven in the north-west corner, a campfire in its mouth and
// its chimney, two blocks wide, climbing through the roof past the ridge,
// with pantry shelves, a dresser and flour barrels along the wall; and
// before it are a little table to sit at and hay for the oven. Columns run
// west to east (the walls x - 4 .. x + 4, the eaves beyond), rows north to
// south (the walls z - 3 .. z + 3, the awning z + 4 .. z + 5).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..........." as const;
const AWNING_POSTS = ".f.......f." as const;
const AWNING = ".HbHbHbHbH." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** The rows of a roof course, `inset` in from the eaves: its stairs, the boards behind them, the gables. */
function roofLayer(inset: number, gable: string): string[] {
  return [
    ...repeat(EMPTY_ROW, inset),
    "nnnnnnnnnnn",
    ".PPPPPPPPP.",
    ...repeat(gable, 5 - 2 * inset),
    ".PPPPPPPPP.",
    "sssssssssss",
    ...repeat(EMPTY_ROW, inset + 1),
  ];
}

/** A layer with the oven's chimney through it, over the row z - 2. */
function withChimney(layer: readonly string[]): string[] {
  return layer.map((row, i) => (i === 2 ? `${row.slice(0, 2)}KK${row.slice(4)}` : row));
}

const CHIMNEY_LAYER: string[] = withChimney(repeat(EMPTY_ROW, 10));

export const BAKERY_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    K: { block_type: "CLAY_BRICKS" },
    X: { block_type: "PLASTER" },
    T: { block_type: "TIMBER_FRAME" },
    P: { block_type: "OAK_PLANKS" },
    H: { block_type: "CHERRY_PLANKS" },
    b: { block_type: "BIRCH_PLANKS" },
    n: { block_type: "OAK_STAIRS", facing: "north" },
    s: { block_type: "OAK_STAIRS", facing: "south" },
    j: { block_type: "STONE_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    F: { block_type: "CAMPFIRE" },
    Q: { block_type: "PANTRY_SHELF" },
    D: { block_type: "CROCKERY_DRESSER" },
    R: { block_type: "BARREL" },
    "#": { block_type: "OAK_TABLE" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    g: { block_type: "PICNIC_BASKET" },
    c: { block_type: "CANDLES" },
    y: { block_type: "HAY_BALE" },
    l: { block_type: "LANTERN" },
    p: { block_type: "FLOWER_POT" },
  },
  layers: [
    // The floor: birch boards inside a cobblestone footing; the step
    // between its lanterns and the window boxes, the awning's posts
    [
      EMPTY_ROW,
      ".CCCCCCCCC.",
      ...repeat(".CbbbbbbbC.", 5),
      ".CCCCCCCCC.",
      "..HHljlHH..",
      AWNING_POSTS,
    ],
    // The brick course: the oven and its fire, the shelves, the dresser and
    // the flour along the back, the counter, the table and the hay by the
    // door, the pots on the window boxes
    [
      EMPTY_ROW,
      ".KKKKKKKKK.",
      ".KKFKQQDRK.",
      ".K.......K.",
      ".K.R##R..K.",
      ".K.......K.",
      ".K#<...lyK.",
      ".KKKK.KKKK.",
      "..pp...pp..",
      AWNING_POSTS,
    ],
    // ...the windows, the oven's brick dome, and what is on the counter
    [
      EMPTY_ROW,
      ".KXXXXNXNK.",
      ".XKKK....X.",
      ".X.......X.",
      ".W.g..c..E.",
      ".W.......E.",
      ".X.......X.",
      ".KSSK.KSSK.",
      EMPTY_ROW,
      AWNING_POSTS,
    ],
    // ...the shop windows' upper panes, the oven's flue
    withChimney([
      EMPTY_ROW,
      ".KXXXXXXXK.",
      ...repeat(".X.......X.", 2),
      ...repeat(".W.......E.", 2),
      ".X.......X.",
      ".KSSK.KSSK.",
      EMPTY_ROW,
      AWNING_POSTS,
    ]),
    // The band of timber framing under the eaves, and the striped awning
    withChimney([
      EMPTY_ROW,
      ".TTTTTTTTT.",
      ...repeat(".T.......T.", 5),
      ".TTTTTTTTT.",
      AWNING,
      AWNING,
    ]),
    // The roof, a course of oak stairs in from the eaves each layer, a
    // window in each gable, up to its ridge
    withChimney(roofLayer(0, ".T.......T.")),
    withChimney(roofLayer(1, ".T.......T.").map((row, i) => (i === 4 ? ".W.......E." : row))),
    withChimney(roofLayer(2, ".T.......T.")),
    withChimney([
      ...repeat(EMPTY_ROW, 3),
      "nnnnnnnnnnn",
      "PPPPPPPPPPP",
      "sssssssssss",
      ...repeat(EMPTY_ROW, 4),
    ]),
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
  // Over the middle of the shop, not of its awning
  origin: [5, 4],
};
