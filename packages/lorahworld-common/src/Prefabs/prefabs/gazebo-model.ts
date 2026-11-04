// gazebo-model.ts
//
// The gazebo, layer by layer (see `../voxel-model.ts`): an open, eight-sided
// garden pavilion seven blocks across. Its floor of pale birch boards stands
// a block up, an oak stair rising to it from each of the four sides between
// slender oak posts at its eight corners, and over it a thatch roof steps in
// to a point with a post at its tip. In the middle a tea table set for tea
// with a chair drawn up to it on each side, and a lantern in each corner
// between them.
// Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** The posts at the floor's eight corners, from the floor up to the roof. */
const POSTS: string[] = [EMPTY_ROW, "..f.f..", ".f...f.", EMPTY_ROW, ".f...f.", "..f.f..", EMPTY_ROW];

export const GAZEBO_MODEL: IVoxelModelSpec = {
  legend: {
    P: { block_type: "BIRCH_PLANKS" },
    n: { block_type: "OAK_STAIRS", facing: "north" },
    s: { block_type: "OAK_STAIRS", facing: "south" },
    w: { block_type: "OAK_STAIRS", facing: "west" },
    e: { block_type: "OAK_STAIRS", facing: "east" },
    f: { block_type: "OAK_FENCE" },
    "#": { block_type: "TEA_TABLE" },
    v: { block_type: "OAK_CHAIR", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    l: { block_type: "LANTERN" },
    H: { block_type: "THATCH" },
    N: { block_type: "THATCH_STAIRS", facing: "north" },
    S: { block_type: "THATCH_STAIRS", facing: "south" },
    W: { block_type: "THATCH_STAIRS", facing: "west" },
    E: { block_type: "THATCH_STAIRS", facing: "east" },
  },
  layers: [
    // The floor, and the stairs up to it on each side
    ["...n...", "..PPP..", ".PPPPP.", "wPPPPPe", ".PPPPP.", "..PPP..", "...s..."],
    // The posts, the table and its chairs, the lanterns between them
    [EMPTY_ROW, "..f.f..", ".flvlf.", "..>#<..", ".fl^lf.", "..f.f..", EMPTY_ROW],
    POSTS,
    POSTS,
    // The thatch, stepping in a course each layer to the point
    ["..NNN..", ".HHHHH.", "WHHHHHE", "WHHHHHE", "WHHHHHE", ".HHHHH.", "..SSS.."],
    [EMPTY_ROW, "..NNN..", ".WHHHE.", ".WHHHE.", ".WHHHE.", "..SSS..", EMPTY_ROW],
    [EMPTY_ROW, EMPTY_ROW, "...N...", "..WHE..", "...S...", EMPTY_ROW, EMPTY_ROW],
    // ...and the post at its tip
    [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, "...f...", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
  ],
};
