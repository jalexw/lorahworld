// wayside-shrine-model.ts
//
// The wayside shrine, layer by layer (see `../voxel-model.ts`): a little
// stone shrine three blocks wide and four deep for a crossroads or the
// place a trail leaves a village. A plinth of old stone brick is climbed by
// one step from the south, a flower pot and a lantern on the plinth
// either side of it; on it a carved pillar carries candles in a niche
// under a tiny gabled roof of stone stairs, and roses and daisies grow at
// its foot. Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

export const WAYSIDE_SHRINE_MODEL: IVoxelModelSpec = {
  legend: {
    B: { block_type: "STONE_BRICKS" },
    M: { block_type: "MOSSY_STONE_BRICKS" },
    K: { block_type: "CHISELED_STONE_BRICKS" },
    S: { block_type: "STONE_STAIRS", facing: "south" },
    "<": { block_type: "STONE_STAIRS", facing: "west" },
    ">": { block_type: "STONE_STAIRS", facing: "east" },
    c: { block_type: "CANDLES" },
    p: { block_type: "FLOWER_POT" },
    l: { block_type: "LANTERN" },
    r: { block_type: "ROSE" },
    d: { block_type: "DAISY" },
  },
  layers: [
    // The plinth, its step, the flowers at its foot
    ["MBB", "BBM", "MSB", "r.d"],
    // The back wall and the sides of the niche, the pillar in it, the pot and the lantern
    ["BMB", "BKM", "p.l", "..."],
    // The candles on the pillar
    ["MKB", "BcB", "...", "..."],
    // The roof's slopes...
    ["<B>", "<B>", "...", "..."],
    // ...and its ridge
    [".K.", ".K.", "...", "..."],
  ],
};
