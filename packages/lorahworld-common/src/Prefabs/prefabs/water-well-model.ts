// water-well-model.ts
//
// The village well, layer by layer (see `../voxel-model.ts`): a round
// cobblestone well two courses high, still water standing in its shaft a
// block below the rim, two oak posts rising from the rim either side with
// the windlass log across between them, and over it all a little gabled
// roof of stone stairs under a brick ridge, its slopes to the north and
// south. Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** A layer with nothing but the two posts, either side of the shaft. */
const POSTS_ROW = ".L...L." as const;

export const WATER_WELL_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    w: { block_type: "STILL_WATER" },
    L: { block_type: "WOOD_LOG" },
    B: { block_type: "STONE_BRICKS" },
    n: { block_type: "STONE_STAIRS", facing: "north" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
  },
  layers: [
    // The well's foot, the water in its shaft
    ["..CCC..", ".CCwCC.", ".CwwwC.", ".CCwCC.", "..CCC.."],
    // The rim, the posts' feet set into it
    ["..CCC..", ".CC.CC.", POSTS_ROW, ".CC.CC.", "..CCC.."],
    [EMPTY_ROW, EMPTY_ROW, POSTS_ROW, EMPTY_ROW, EMPTY_ROW],
    // The windlass across the shaft
    [EMPTY_ROW, EMPTY_ROW, ".LLLLL.", EMPTY_ROW, EMPTY_ROW],
    // The roof, a course of stairs in from the eaves each layer
    ["nnnnnnn", EMPTY_ROW, POSTS_ROW, EMPTY_ROW, "sssssss"],
    [EMPTY_ROW, "nnnnnnn", POSTS_ROW, "sssssss", EMPTY_ROW],
    // ...and the ridge on the posts' heads
    [EMPTY_ROW, EMPTY_ROW, "BBBBBBB", EMPTY_ROW, EMPTY_ROW],
  ],
};
