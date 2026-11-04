// market-stall-model.ts
//
// A market stall, layer by layer (see `../voxel-model.ts`): five blocks
// square on four log posts, open at the sides for the stallholder to step
// in, under a striped awning of rosy cherry and creamy birch planks that
// steps up over the back. A counter of barrels across the front shows the
// wares — a flower pot and a lantern on the barrels, a pumpkin on a hay
// bale between them, two more pumpkins on the ground before it — and
// behind, against the back, barrels either side of a chest with a lantern
// on it and flower pots on the barrels. Its front faces south. Columns run
// west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "....." as const;
/** The awning's stripes, running front to back. */
const AWNING_ROW = "CDCDC" as const;

export const MARKET_STALL_MODEL: IVoxelModelSpec = {
  legend: {
    L: { block_type: "WOOD_LOG" },
    R: { block_type: "BARREL" },
    k: { block_type: "CHEST", facing: "south" },
    h: { block_type: "HAY_BALE" },
    u: { block_type: "PUMPKIN" },
    p: { block_type: "FLOWER_POT" },
    l: { block_type: "LANTERN" },
    C: { block_type: "CHERRY_PLANKS" },
    D: { block_type: "BIRCH_PLANKS" },
  },
  layers: [
    // The posts, the barrels and chest at the back, the counter, the pumpkins
    ["LRkRL", EMPTY_ROW, EMPTY_ROW, "LRhRL", ".u.u."],
    // The wares on the barrels and the bale
    ["LplpL", EMPTY_ROW, EMPTY_ROW, "LpulL", EMPTY_ROW],
    ["L...L", EMPTY_ROW, EMPTY_ROW, "L...L", EMPTY_ROW],
    // The awning over the front, the back posts running on up...
    ["L...L", AWNING_ROW, AWNING_ROW, AWNING_ROW, AWNING_ROW],
    // ...to its raised back
    [AWNING_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
  ],
};
