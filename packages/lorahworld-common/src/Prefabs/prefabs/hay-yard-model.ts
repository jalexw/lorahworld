// hay-yard-model.ts
//
// The hay yard, layer by layer (see `../voxel-model.ts`): a corner of a
// farmyard thirteen blocks by eleven, fenced in oak with an opening three
// blocks wide in its south side for the cart. Along the north-west a
// haystack is piled three bales high in steps, a smaller one two high
// below it; a plank trough of still water stands along the east side, and
// a hand cart is drawn up in front of it — a bed of boards up on the axle
// between two wheels, its shafts of fence reaching towards the way in and
// propped level on a post, loaded with bales. Barrels stand in the corner by the opening. Columns
// run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer } from "./model-layers";

const COLS = 13 as const;
const ROWS = 11 as const;

export const HAY_YARD_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "OAK_FENCE" },
    H: { block_type: "HAY_BALE" },
    P: { block_type: "OAK_PLANKS" },
    w: { block_type: "STILL_WATER" },
    O: { block_type: "WOOD_LOG" },
    B: { block_type: "PINE_PLANKS" },
    R: { block_type: "BARREL" },
    l: { block_type: "LANTERN" },
    g: { block_type: "TALL_GRASS" },
    o: { block_type: "DANDELION" },
  },
  layers: [
    // The fence, the haystacks' feet, the trough, the cart's wheels on their axle and its prop
    [
      "fffffffffffff",
      "fHHHH....PPPf",
      "fHHHH....PwPf",
      "fHHH..g..PwPf",
      "f........PPPf",
      "fg..........f",
      "f.........O.f",
      "fHHH...f..O.f",
      "fHH.......O.f",
      "fRR..o.....gf",
      "fffff...fffff",
    ],
    // The stacks' second course, the cart's bed and shafts, the lanterns by the opening
    stampedLayer(COLS, ROWS, [
      { char: "H", cells: [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [1, 7], [2, 7]] },
      { char: "B", cells: [[9, 7], [10, 7], [11, 7]] },
      { char: "f", cells: [[7, 7], [8, 7]] },
      { char: "R", cells: [[1, 9]] },
      { char: "l", cells: [[4, 10], [8, 10]] },
    ]),
    // ...the great stack's top and the cart's load
    stampedLayer(COLS, ROWS, [{ char: "H", cells: [[1, 1], [2, 1], [10, 7], [11, 7]] }]),
  ],
};
