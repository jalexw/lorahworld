// wheat-field-model.ts
//
// The wheat field, layer by layer (see `../voxel-model.ts`): a field
// eleven blocks by nine fenced round in oak, sown with wheat in two plots
// either side of a path of bare earth — ripe and golden, ready for the
// harvest, and replanted as it is harvested like any crop (see `@/Farming`)
// — and a scarecrow standing guard in the middle of the path: a pole of
// fence posts with a pumpkin for a head. Columns run west to east, rows
// north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { getBlockGrowthStageCount } from "@/Blocks/BlockType";

const EMPTY_ROW = "..........." as const;
const FENCE_ROW = "fffffffffff" as const;
const WHEAT_ROW = "fWWWWWWWWWf" as const;

/** The stage the field's wheat is set down at: its last, ripe. */
export const WHEAT_FIELD_GROWTH_STAGE: number = (getBlockGrowthStageCount("WHEAT") ?? 1) - 1;

export const WHEAT_FIELD_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "OAK_FENCE" },
    W: { block_type: "WHEAT", growth_stage: WHEAT_FIELD_GROWTH_STAGE },
    p: { block_type: "PUMPKIN" },
  },
  layers: [
    // The fence, the two plots and the path between them, the scarecrow's pole
    [FENCE_ROW, WHEAT_ROW, WHEAT_ROW, WHEAT_ROW, "f....f....f", WHEAT_ROW, WHEAT_ROW, WHEAT_ROW, FENCE_ROW],
    [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, ".....f.....", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
    // ...and its head
    [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, ".....p.....", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
  ],
};
