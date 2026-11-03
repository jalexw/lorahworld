// thatched-cottage-model.ts
//
// The thatched cottage, layer by layer (see `../voxel-model.ts`): a long,
// low house nine blocks by seven on a cobblestone footing, its walls of
// whitewashed plaster between courses of timber framing and oak corner
// posts, under a deep golden thatch that slopes to the north and south from
// a thatch ridge and overhangs the walls front and back — the gables
// timber-framed under it. The door is in the middle of the south front, up
// a stone step between two lanterns, flower pots and roses, with a pair of
// glazed windows either side; there are two windows in the north wall and
// two in the west gable, every one glazed and facing out. Inside, on oak
// boards, a campfire burns in a cobblestone hearth in the east gable under
// a clay brick chimney rising past the ridge, a woven rug before it; an oak
// table with four chairs drawn up to it stands in the west end, two
// bookshelves and two barrels line the north wall, and a workbench, a
// lantern and a chest the south wall. Every room is three blocks high, as
// a player stands. Columns run west to east (x - 5 .. x + 5: the house's
// walls are x - 4 .. x + 4, the chimney x + 5), rows north to south
// (z - 4 .. z + 4: the walls z - 3 .. z + 3, the eaves and the step beyond).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..........." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A layer with only the chimney standing in it, outside the east gable. */
const CHIMNEY_LAYER: string[] = [...repeat(EMPTY_ROW, 4), "..........K", ...repeat(EMPTY_ROW, 4)];

export const THATCHED_COTTAGE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    T: { block_type: "TIMBER_FRAME" },
    X: { block_type: "PLASTER" },
    K: { block_type: "CLAY_BRICKS" },
    H: { block_type: "THATCH" },
    n: { block_type: "THATCH_STAIRS", facing: "north" },
    s: { block_type: "THATCH_STAIRS", facing: "south" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    j: { block_type: "STONE_STAIRS", facing: "south" },
    F: { block_type: "CAMPFIRE" },
    "#": { block_type: "OAK_TABLE" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    v: { block_type: "OAK_CHAIR", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    R: { block_type: "BARREL" },
    k: { block_type: "BOOKSHELF" },
    b: { block_type: "WORKBENCH" },
    x: { block_type: "CHEST", facing: "west" },
    r: { block_type: "WOVEN_RUG" },
    l: { block_type: "LANTERN" },
    p: { block_type: "FLOWER_POT" },
    o: { block_type: "ROSE" },
  },
  layers: [
    // The floor: oak boards inside a cobblestone footing, the chimney's
    // foot, and the step before the door between its lanterns, pots and roses
    [
      EMPTY_ROW,
      ".CCCCCCCCC.",
      ...repeat(".CPPPPPPPC.", 2),
      ".CPPPPPPPCK",
      ...repeat(".CPPPPPPPC.", 2),
      ".CCCCCCCCC.",
      "..opljlpo..",
    ],
    // The timber-framed lower course: the table and its chairs, the
    // bookshelves and barrels, the hearth and its rug, the workbench, a
    // lantern and the chest, the door between its posts
    [
      EMPTY_ROW,
      ".LTTTTTTTL.",
      ".TRv.kk.RT.",
      ".T>#<..rrC.",
      ".T.^...rrFK",
      ".T.....rrC.",
      ".Tbl....xT.",
      ".LTTL.LTTL.",
      EMPTY_ROW,
    ],
    // ...the plastered course and its glazed windows
    [
      EMPTY_ROW,
      ".LXNXXXNXL.",
      ".X.......X.",
      ".W.......X.",
      ".X.......CK",
      ".W.......X.",
      ".X.......X.",
      ".LSSL.LSSL.",
      EMPTY_ROW,
    ],
    // ...and timber framing again under the eaves, beside the door
    [
      EMPTY_ROW,
      ".LTTTTTTTL.",
      ...repeat(".T.......T.", 2),
      ".T.......CK",
      ...repeat(".T.......T.", 2),
      ".LTTL.LTTL.",
      EMPTY_ROW,
    ],
    // The thatch, a course of thatch stairs in from the eaves each layer,
    // laid on thatch, the gables timber-framed between
    [
      ".nnnnnnnnn.",
      ".HHHHHHHHH.",
      ...repeat(".T.......T.", 2),
      ".T.......TK",
      ...repeat(".T.......T.", 2),
      ".HHHHHHHHH.",
      ".sssssssss.",
    ],
    [
      EMPTY_ROW,
      ".nnnnnnnnn.",
      ".HHHHHHHHH.",
      ".T.......T.",
      ".T.......TK",
      ".T.......T.",
      ".HHHHHHHHH.",
      ".sssssssss.",
      EMPTY_ROW,
    ],
    [
      ...repeat(EMPTY_ROW, 2),
      ".nnnnnnnnn.",
      ".HHHHHHHHH.",
      ".T.......TK",
      ".HHHHHHHHH.",
      ".sssssssss.",
      ...repeat(EMPTY_ROW, 2),
    ],
    // ...the ridge, and the chimney past it
    [...repeat(EMPTY_ROW, 3), ".nnnnnnnnn.", ".HHHHHHHHHK", ".sssssssss.", ...repeat(EMPTY_ROW, 3)],
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
};
