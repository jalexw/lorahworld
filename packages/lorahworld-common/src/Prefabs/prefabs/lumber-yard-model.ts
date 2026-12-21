// lumber-yard-model.ts
//
// The lumber yard, layer by layer (see `../voxel-model.ts`): a
// woodcutter's yard thirteen blocks by nine, open to the south. Oak logs
// are stacked three high in a long pile along the north side and birch and
// pine two high down the west; in the north-east corner a lean-to on log
// posts, its thatch sloping to the south, keeps the rain off a pile of sawn
// boards and a rack of tools. A chopping stump stands in the yard with chips of
// stone about it and a workbench and a barrel near by, and a campfire
// burns in a ring of stones with a log to sit on. Columns run west to
// east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer, type TModelCell } from "./model-layers";

const COLS = 13 as const;
const ROWS = 9 as const;

/** The lean-to's posts, as [column, row]: the back pair a block taller than the front. */
const BACK_POSTS: readonly TModelCell[] = [[8, 0], [12, 0]];
const FRONT_POSTS: readonly TModelCell[] = [[8, 2], [12, 2]];

/** A course of the lean-to's roof, along one row over its posts. */
function roofCourse(char: string, row: number): { char: string; cells: TModelCell[] } {
  return { char, cells: [8, 9, 10, 11, 12].map((col): TModelCell => [col, row]) };
}

export const LUMBER_YARD_MODEL: IVoxelModelSpec = {
  legend: {
    L: { block_type: "WOOD_LOG" },
    I: { block_type: "BIRCH_LOG" },
    N: { block_type: "PINE_LOG" },
    p: { block_type: "PINE_PLANKS" },
    k: { block_type: "OAK_PLANKS" },
    s: { block_type: "THATCH_STAIRS", facing: "south" },
    t: { block_type: "THATCH" },
    A: { block_type: "WEAPON_RACK", facing: "south" },
    W: { block_type: "WORKBENCH" },
    R: { block_type: "BARREL" },
    F: { block_type: "CAMPFIRE" },
    o: { block_type: "STONES" },
    l: { block_type: "LANTERN" },
    g: { block_type: "TALL_GRASS" },
    m: { block_type: "MUSHROOM" },
  },
  layers: [
    // The piles' feet, the lean-to's posts, the stump, the fire
    [
      "LLLLLL..LppAL",
      "LLLLLL...pp..",
      "m.......L...L",
      "II..........g",
      "II.......o.WR",
      "NN.o....oL...",
      "NN.Fo....o...",
      "II.o.........",
      "g..L......g..",
    ],
    // The second course of logs, the boards piled up, a lantern on the workbench
    stampedLayer(COLS, ROWS, [
      { char: "L", cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1], [2, 1], [3, 1], [4, 1], ...BACK_POSTS, ...FRONT_POSTS] },
      { char: "I", cells: [[0, 4]] },
      { char: "N", cells: [[0, 5], [0, 6]] },
      { char: "k", cells: [[9, 0], [10, 0]] },
      { char: "l", cells: [[11, 4]] },
    ]),
    // ...the top of the long pile
    stampedLayer(COLS, ROWS, [{ char: "L", cells: [[1, 0], [2, 0], [3, 0], ...BACK_POSTS, ...FRONT_POSTS] }]),
    // The roof, stepping up from its eaves to a flat course along the back
    stampedLayer(COLS, ROWS, [{ char: "L", cells: BACK_POSTS }, roofCourse("s", 2)]),
    stampedLayer(COLS, ROWS, [roofCourse("t", 0), roofCourse("s", 1)]),
  ],
};
