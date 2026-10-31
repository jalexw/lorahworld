// animal-pen-model.ts
//
// The animal pen, layer by layer (see `../voxel-model.ts`): a paddock
// eleven blocks by nine, closed all round by oak fences — no animal steps
// over one, though a player hops it — with a plank trough of still water
// along the north side, a lean-to shelter on log posts in the north-east
// corner under a planked roof sloping south, and tufts of grass and a few
// flowers about the ground. Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "..........." as const;
const FENCE_ROW = "fffffffffff" as const;

export const ANIMAL_PEN_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "OAK_FENCE" },
    P: { block_type: "OAK_PLANKS" },
    w: { block_type: "STILL_WATER" },
    L: { block_type: "WOOD_LOG" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    g: { block_type: "TALL_GRASS" },
    d: { block_type: "DAISY" },
    o: { block_type: "DANDELION" },
  },
  layers: [
    // The fence round it, the trough, the shelter's posts, the grass
    [
      FENCE_ROW,
      "f.PPPP.L.Lf",
      "f.PwwP.L.Lf",
      "f.PPPP....f",
      "f......g..f",
      "f.g....d..f",
      "f....g...gf",
      "f.og......f",
      FENCE_ROW,
    ],
    // The shelter's posts
    [EMPTY_ROW, ".......L.L.", ".......L.L.", ...Array.from({ length: 6 }, () => EMPTY_ROW)],
    [EMPTY_ROW, ".......L.L.", ".......L.L.", ...Array.from({ length: 6 }, () => EMPTY_ROW)],
    // ...and its roof, sloping to the south
    [EMPTY_ROW, "......PPPPP", "......sssss", ...Array.from({ length: 6 }, () => EMPTY_ROW)],
  ],
};
