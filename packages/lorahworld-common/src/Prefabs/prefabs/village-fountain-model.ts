// village-fountain-model.ts
//
// The village fountain, layer by layer (see `../voxel-model.ts`): a round
// pool nine blocks across for the middle of a square — still water inside
// an octagonal rim of stone stairs facing out, so the rim is a ring of
// seats to sit on round the pool, with stone brick at its corners — and in
// the middle of the pool a stone brick pedestal carrying a water fountain
// (see `@/Blocks/fountain-block-types.ts`), its jet playing a block above
// the water. Lanterns stand on the rim's corners with flower pots beside
// them, and roses and tulips grow at the plaza's corners. Columns run west
// to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "........." as const;

/** A layer with nothing but the pedestal (or the fountain on it) in the middle. */
function centreLayer(char: string): string[] {
  return [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, `....${char}....`, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW];
}

export const VILLAGE_FOUNTAIN_MODEL: IVoxelModelSpec = {
  legend: {
    B: { block_type: "STONE_BRICKS" },
    w: { block_type: "STILL_WATER" },
    "^": { block_type: "STONE_STAIRS", facing: "north" },
    v: { block_type: "STONE_STAIRS", facing: "south" },
    "<": { block_type: "STONE_STAIRS", facing: "west" },
    ">": { block_type: "STONE_STAIRS", facing: "east" },
    F: { block_type: "FOUNTAIN" },
    l: { block_type: "LANTERN" },
    p: { block_type: "FLOWER_POT" },
    o: { block_type: "ROSE" },
    t: { block_type: "TULIP" },
  },
  layers: [
    // The pool inside its rim of seats, the pedestal's foot, the flowers
    [
      "ot.....to",
      "..^^^^^..",
      ".BBwwwBB.",
      ".<wwwww>.",
      ".<wwBww>.",
      ".<wwwww>.",
      ".BBwwwBB.",
      "..vvvvv..",
      "ot.....to",
    ],
    // Lanterns and flower pots on the rim's corners, the pedestal rising
    [
      EMPTY_ROW,
      EMPTY_ROW,
      ".lp...pl.",
      EMPTY_ROW,
      "....B....",
      EMPTY_ROW,
      ".lp...pl.",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // ...and the fountain on it
    centreLayer("F"),
  ],
};
