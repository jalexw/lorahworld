// lily-pond-model.ts
//
// The lily pond, layer by layer (see `../voxel-model.ts`): an ornamental
// pond of no regular shape, still water held a block above the ground
// inside a rim of cobblestone and mossy stone (nothing under the ground
// layer shows, so it is raised rather than dug), lilies in flower on its
// water. A stone step on the south side leads up onto a little jetty of
// planks, level with the rim, that runs out over the middle of the pond.
// Ferns, bluebells and lavender grow thick round the rim, and on the grass
// before it a bench of two chairs looks over the water on either side of
// the step, lit by lanterns on the rim by the jetty. Columns run west to
// east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer } from "./model-layers";

const COLS = 13 as const;
const ROWS = 10 as const;

export const LILY_POND_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    M: { block_type: "MOSSY_STONE" },
    w: { block_type: "STILL_WATER" },
    P: { block_type: "OAK_PLANKS" },
    S: { block_type: "STONE_STAIRS", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    i: { block_type: "LILY" },
    n: { block_type: "LANTERN" },
    e: { block_type: "FERN" },
    b: { block_type: "BLUEBELL" },
    v: { block_type: "LAVENDER" },
    g: { block_type: "TALL_GRASS" },
    B: { block_type: "BUSH" },
  },
  layers: [
    // The water inside its rim, the jetty and its step, the planting, the benches
    [
      ".ebgCMCCbve..",
      "eBCMwwwwCMeb.",
      "bCwwwwwwwwMCv",
      "gMwwwwPwwwwCe",
      "vCwwwwPwwwwMb",
      "e.CMwwPwwCCBe",
      ".bveCCPMCeb..",
      "...gbiSibg...",
      "..^^.....^^..",
      "vb.........bv",
    ],
    // The lilies on the water, the lanterns either side of the jetty
    stampedLayer(COLS, ROWS, [
      { char: "i", cells: [[5, 1], [3, 2], [8, 2], [2, 4], [4, 4], [9, 3], [8, 5]] },
      { char: "n", cells: [[5, 6], [7, 6]] },
    ]),
  ],
};
