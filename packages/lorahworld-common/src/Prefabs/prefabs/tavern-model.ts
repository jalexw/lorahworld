// tavern-model.ts
//
// The tavern, layer by layer (see `../voxel-model.ts`): the village's
// biggest house, a long hall thirteen blocks by nine on a cobblestone
// footing, framed in oak posts every few blocks with pine boards below and
// timber framing above, a beam of logs under the eaves, its walls four
// blocks high under a great thatch that slopes to the north and south from
// a thatch ridge and overhangs the walls front and back. The door is in the
// middle of the south front, up a stone step between two lanterns, with
// hay bales stacked to one side and barrels to the other; glazed windows
// run between the posts all round, facing out. Inside, on pine boards, a
// big campfire burns in a cobblestone hearth in the west gable under a clay
// brick chimney rising past the ridge, a woven rug before it; two long oak
// tables, chairs drawn up round each, and a small table by the bar fill the
// hall; and the bar runs down the east side — a counter of barrels, and
// behind it a workbench, more barrels (stacked two high), the chest and a
// bookshelf against the east wall. Lanterns stand in the corners. The
// doorway is three blocks high, the hall four. Columns run west to east
// (x - 7 .. x + 7: the chimney, the walls x - 6 .. x + 6, the yard beyond),
// rows north to south (z - 5 .. z + 5: the eaves, the walls z - 4 .. z + 4,
// the eaves and the step).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..............." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A gable row of a roof layer: timber framing at each end, the chimney outside the west one. */
const GABLE_ROW = ".T...........T." as const;
const CHIMNEY_GABLE_ROW = "KT...........T." as const;
const STAIRS_N = ".nnnnnnnnnnnnn." as const;
const STAIRS_S = ".sssssssssssss." as const;
const THATCH = ".HHHHHHHHHHHHH." as const;

/**
 * A layer of the thatch: a course of thatch stairs `inset` rows in from the
 * eaves, laid on thatch, the gables between — the middle row the chimney's.
 */
function roofLayer(inset: number): string[] {
  const gables: number = 7 - 2 * inset;
  const half: number = (gables - 1) / 2;
  return [
    ...repeat(EMPTY_ROW, inset),
    STAIRS_N,
    THATCH,
    ...repeat(GABLE_ROW, half),
    CHIMNEY_GABLE_ROW,
    ...repeat(GABLE_ROW, half),
    THATCH,
    STAIRS_S,
    ...repeat(EMPTY_ROW, inset),
  ];
}

/** A layer with only the chimney standing in it, outside the west gable. */
const CHIMNEY_LAYER: string[] = [...repeat(EMPTY_ROW, 5), "K..............", ...repeat(EMPTY_ROW, 5)];

export const TAVERN_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "PINE_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    T: { block_type: "TIMBER_FRAME" },
    K: { block_type: "CLAY_BRICKS" },
    H: { block_type: "THATCH" },
    n: { block_type: "THATCH_STAIRS", facing: "north" },
    s: { block_type: "THATCH_STAIRS", facing: "south" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    j: { block_type: "STONE_STAIRS", facing: "south" },
    F: { block_type: "CAMPFIRE" },
    "#": { block_type: "OAK_TABLE" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    v: { block_type: "OAK_CHAIR", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    R: { block_type: "BARREL" },
    b: { block_type: "WORKBENCH" },
    k: { block_type: "BOOKSHELF" },
    x: { block_type: "CHEST", facing: "west" },
    r: { block_type: "WOVEN_RUG" },
    l: { block_type: "LANTERN" },
    y: { block_type: "HAY_BALE" },
  },
  layers: [
    // The floor: pine boards inside a cobblestone footing, the chimney's
    // foot, and the step before the door between its lanterns, the hay
    // bales and the barrels
    [
      EMPTY_ROW,
      ".CCCCCCCCCCCCC.",
      ...repeat(".CPPPPPPPPPPPC.", 3),
      "KCPPPPPPPPPPPC.",
      ...repeat(".CPPPPPPPPPPPC.", 3),
      ".CCCCCCCCCCCCC.",
      "..yy.l.j.l.RR..",
    ],
    // The pine course between the posts: the hearth and its rug, the long
    // tables and their chairs, the small table, the bar and what is behind
    // it, the lanterns, the door
    [
      EMPTY_ROW,
      ".LPPLPPLPPLPPL.",
      ".Pl.vv......bP.",
      ".P.>##<.....RP.",
      ".Crr^^..v.R.RP.",
      "KFrr....#<R.xP.",
      ".Crrvv..^.R.RP.",
      ".P.>##<...R.RP.",
      ".Pl.^^...l..kP.",
      ".LPPLPL.LPLPPL.",
      EMPTY_ROW,
    ],
    // ...the windows between the posts, and the barrels stacked behind the bar
    [
      EMPTY_ROW,
      ".LNNLNNLNNLNNL.",
      ".T...........T.",
      ".W...........E.",
      ".C..........RT.",
      "KC...........T.",
      ".C..........RT.",
      ".W...........E.",
      ".T...........T.",
      ".LSSLSL.LSLSSL.",
      EMPTY_ROW,
    ],
    // ...timber framing over the windows and beside the door
    [
      EMPTY_ROW,
      ".LTTLTTLTTLTTL.",
      ...repeat(".T...........T.", 3),
      "KC...........T.",
      ...repeat(".T...........T.", 3),
      ".LTTLTL.LTLTTL.",
      EMPTY_ROW,
    ],
    // ...and the beam of logs round under the eaves
    [
      EMPTY_ROW,
      ".LLLLLLLLLLLLL.",
      ...repeat(".L...........L.", 3),
      "KC...........L.",
      ...repeat(".L...........L.", 3),
      ".LLLLLLLLLLLLL.",
      EMPTY_ROW,
    ],
    // The thatch, a course of thatch stairs in from the eaves each layer
    roofLayer(0),
    roofLayer(1),
    roofLayer(2),
    roofLayer(3),
    // ...the ridge, and the chimney past it
    [...repeat(EMPTY_ROW, 4), STAIRS_N, "KHHHHHHHHHHHHH.", STAIRS_S, ...repeat(EMPTY_ROW, 4)],
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
};
