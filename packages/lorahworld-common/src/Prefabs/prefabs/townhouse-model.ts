// townhouse-model.ts
//
// The townhouse, layer by layer (see `../voxel-model.ts`): a tall, narrow
// house for a street of them, only five blocks wide — its roof ends flush
// with its side walls, so its neighbours can stand hard by — and nine deep.
// It is timber-framed: oak posts at its corners and halfway along its
// sides, courses of timber framing and whitewashed plaster between them,
// blank to the neighbours and glazed to the street and the yard. The upper
// storey juts out a block over the street on its oak sill, sheltering the
// step, its lanterns and flower pots, under a slate roof of stone stairs
// whose gable faces the street. The door is in the middle of the south
// front, a window either side. Downstairs, on pine boards, a campfire
// burns in a brick hearth in the north wall, its chimney rising outside
// past the ridge, with a pantry shelf and a rug by it and a little table
// for two; a flight of oak stairs climbs the east wall northwards, barrels
// stored under its top, to a landing at the back. Upstairs, past the
// fences railing off the stairwell, the bedroom looks out over the street:
// a bed, a rug, a bookshelf, a chest and a lantern under a wide window.
// The doorway and both floors are three blocks high, as a player stands.
// Columns run west to east (x - 2 .. x + 2), rows north to south (the
// chimney z - 5, the walls z - 4 .. z + 4, the jetty over the step z + 5,
// the eaves z + 6).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "....." as const;
const CHIMNEY_ROW = "..K.." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** The side walls of a storey's course, seven rows deep, a post halfway along. */
function sideWalls(wall: string): string[] {
  const row = `${wall}...${wall}`;
  return [...repeat(row, 3), "L...L", ...repeat(row, 3)];
}

/** A layer with only the chimney standing in it. */
const CHIMNEY_LAYER: string[] = [CHIMNEY_ROW, ...repeat(EMPTY_ROW, 11)];

export const TOWNHOUSE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "PINE_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    T: { block_type: "TIMBER_FRAME" },
    X: { block_type: "PLASTER" },
    K: { block_type: "CLAY_BRICKS" },
    B: { block_type: "STONE_BRICKS" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    j: { block_type: "STONE_STAIRS", facing: "south" },
    // The flight to the upper floor, climbed northwards
    u: { block_type: "OAK_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    F: { block_type: "CAMPFIRE" },
    Q: { block_type: "PANTRY_SHELF" },
    R: { block_type: "BARREL" },
    "#": { block_type: "OAK_TABLE" },
    v: { block_type: "OAK_CHAIR", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    r: { block_type: "WOVEN_RUG" },
    b: { block_type: "BED", facing: "west" },
    k: { block_type: "BOOKSHELF" },
    x: { block_type: "CHEST", facing: "north" },
    l: { block_type: "LANTERN" },
    p: { block_type: "FLOWER_POT" },
  },
  layers: [
    // The ground floor: pine boards inside a cobblestone footing, the
    // chimney's foot, the step between its lanterns and flower pots
    [CHIMNEY_ROW, "CCCCC", ...repeat("CPPPC", 7), "CCCCC", "pljlp", EMPTY_ROW],
    // The ground floor's walls: the hearth, the pantry shelf and the rug,
    // the barrels and the boarding under the stairs, the foot of the
    // flight, the table for two, a lantern in the window, the door
    [
      CHIMNEY_ROW,
      "LKFKL",
      "TQ.RT",
      "T.rRT",
      "T.rPT",
      "Lv.uL",
      "T#..T",
      "T^..T",
      "T..lT",
      "LT.TL",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // ...the windows either side of the door, and the next stair
    [
      CHIMNEY_ROW,
      "LKKKL",
      "X..RX",
      "X...X",
      "X..uX",
      "L...L",
      ...repeat("X...X", 3),
      "LS.SL",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // ...the framing over them, and the next stair
    [
      CHIMNEY_ROW,
      "LTKTL",
      "T...T",
      "T..uT",
      "T...T",
      "L...L",
      ...repeat("T...T", 3),
      "LT.TL",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // The upper floor on its oak sill, jettied out over the step, open
    // over the flight, the top stair in it
    [
      CHIMNEY_ROW,
      "LLLLL",
      "LPPuL",
      ...repeat("LPP.L", 4),
      ...repeat("LPPPL", 3),
      "LLLLL",
      EMPTY_ROW,
    ],
    // The upper storey: the fences round the stairwell, and the bedroom at
    // the front
    [
      CHIMNEY_ROW,
      "LTTTL",
      "T...T",
      "T.f.T",
      "T.f.T",
      "L.f.L",
      "T.f.T",
      "T.ffT",
      "T.rbT",
      "TkxlT",
      "LTTTL",
      EMPTY_ROW,
    ],
    // ...its windows: a wide one over the street, a pair over the yard
    [CHIMNEY_ROW, "LNXNL", ...sideWalls("X"), "X...X", "LSSSL", EMPTY_ROW],
    // ...and the framing under the eaves
    [CHIMNEY_ROW, "LTTTL", ...sideWalls("T"), "T...T", "LTTTL", EMPTY_ROW],
    // The roof, a course of stairs in from the walls each layer, its
    // gables framed between them, up to a stone ridge
    ["w.K.e", "wTTTe", ...repeat("wP.Pe", 8), "wTTTe", "w...e"],
    [".wKe.", ...repeat(".wBe.", 11)],
    CHIMNEY_LAYER,
    CHIMNEY_LAYER,
  ],
  // Over the middle of the ground floor, not of its jetty and eaves
  origin: [2, 5],
};
