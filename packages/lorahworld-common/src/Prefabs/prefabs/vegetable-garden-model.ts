// vegetable-garden-model.ts
//
// The vegetable garden, layer by layer (see `../voxel-model.ts`): a kitchen
// garden eleven blocks by ten inside a white picket fence, four beds of
// tilled soil either side of the paths that cross in its middle — wheat
// standing ripe, a patch of pumpkins, a bed sown row after row so each
// row is younger than the last, and greens coming up between furrows —,
// with sunflowers along the north fence, a water barrel at one end of the
// path and a harvest basket at the other. At the head of the path a
// scarecrow stands guard: a fence post, a hay bale for a body with fence
// rails for arms, and a pumpkin for a head. The gate is a gap in the middle
// of the south side, a lantern on the post either side of it. Columns run
// west to east, rows north to south.

import { getBlockGrowthStageCount } from "@/Blocks/BlockType";
import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer } from "./model-layers";

const COLS = 11 as const;
const ROWS = 10 as const;

/** The last stage of the garden's wheat: ripe. */
const RIPE_STAGE: number = (getBlockGrowthStageCount("WHEAT") ?? 1) - 1;

export const VEGETABLE_GARDEN_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "WHITE_PICKET_FENCE" },
    "~": { block_type: "TILLED_SOIL" },
    0: { block_type: "WHEAT", growth_stage: 0 },
    1: { block_type: "WHEAT", growth_stage: 1 },
    2: { block_type: "WHEAT", growth_stage: 2 },
    3: { block_type: "WHEAT", growth_stage: 3 },
    W: { block_type: "WHEAT", growth_stage: RIPE_STAGE },
    p: { block_type: "PUMPKIN" },
    s: { block_type: "SUNFLOWER" },
    d: { block_type: "DAISY" },
    F: { block_type: "OAK_FENCE" },
    H: { block_type: "HAY_BALE" },
    R: { block_type: "BARREL" },
    u: { block_type: "PICNIC_BASKET" },
    l: { block_type: "LANTERN" },
  },
  layers: [
    // The fence and its gate, the beds and the paths, the scarecrow's post
    [
      "fffffffffff",
      "fsdssdssdsf",
      "fWWWWF~p~pf",
      "fWWWW.p~p~f",
      "fWWWW.~p~pf",
      "fR.......uf",
      "f3333.1~1~f",
      "f2222.1~1~f",
      "f0000.1~1~f",
      "fffff.fffff",
    ],
    // The scarecrow's body and arms, the lanterns on the gate's posts
    stampedLayer(COLS, ROWS, [
      { char: "F", cells: [[4, 2], [6, 2]] },
      { char: "H", cells: [[5, 2]] },
      { char: "l", cells: [[4, 9], [6, 9]] },
    ]),
    // ...and its head
    stampedLayer(COLS, ROWS, [{ char: "p", cells: [[5, 2]] }]),
  ],
};
