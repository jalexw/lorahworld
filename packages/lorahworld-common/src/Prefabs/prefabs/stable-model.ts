// stable-model.ts
//
// The stable, layer by layer (see `../voxel-model.ts`): a long, low shed
// fourteen blocks by seven under a thatch that slopes to the north and
// south and overhangs it, walled in pine boards at the back and the ends
// and open all along its south front, where oak posts carry the beam. It
// stands on the bare ground, so a horse walks straight in. Oak fences part
// it into three stalls two blocks wide, strewn with straw, each fenced
// across half its front — hay in the two at the ends, a cobblestone trough
// of still water at the back of the middle one — and, between the last two,
// the way in: the tack bay, three blocks wide, with a barrel on another, a
// workbench under the window and a chest at the back, a bale of hay by the
// post and a lantern either side of its mouth. Three blocks clear under
// its beams, as a player stands. Columns run west to east (x - 8 .. x + 5,
// the tack bay x - 1 .. x + 1), rows north to south (the walls z - 3 ..
// z + 3, the eaves beyond).

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = ".............." as const;
const POSTS = "L..L..L...L..L" as const;
const GABLES = "P............P" as const;
const THATCH = "HHHHHHHHHHHHHH" as const;
const STAIRS_N = "nnnnnnnnnnnnnn" as const;
const STAIRS_S = "ssssssssssssss" as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** A layer of the thatch, `inset` rows in from the eaves: its stairs, the thatch under them, the boarded gables. */
function roofLayer(inset: number): string[] {
  return [
    ...repeat(EMPTY_ROW, inset),
    STAIRS_N,
    THATCH,
    ...repeat(GABLES, 5 - 2 * inset),
    THATCH,
    STAIRS_S,
    ...repeat(EMPTY_ROW, inset),
  ];
}

export const STABLE_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "PINE_PLANKS" },
    L: { block_type: "WOOD_LOG" },
    H: { block_type: "THATCH" },
    n: { block_type: "THATCH_STAIRS", facing: "north" },
    s: { block_type: "THATCH_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    y: { block_type: "HAY_BALE" },
    o: { block_type: "STILL_WATER" },
    g: { block_type: "TALL_GRASS" },
    R: { block_type: "BARREL" },
    b: { block_type: "WORKBENCH" },
    x: { block_type: "CHEST", facing: "south" },
    l: { block_type: "LANTERN" },
  },
  layers: [
    // On the ground: the boarded walls, the stalls between their fences
    // with their hay, their straw and the trough, the tack bay, the posts
    // and half-gates along the front, the lanterns before them
    [
      EMPTY_ROW,
      "LPPLPPLPPPLPPL",
      "PygCooCRbxfyyP",
      "P.gfCCf...f.gP",
      "L..fg.f...fg.L",
      "Pg.f.gf...f..P",
      "P..f..f..yf.gP",
      "Lf.L.fL...L.fL",
      "......l...l...",
    ],
    // The walls, a window over the workbench, the barrel on the barrel
    [
      EMPTY_ROW,
      "LPPLPPLPNPLPPL",
      "Py.....R.....P",
      "P............P",
      "L............L",
      ...repeat("P............P", 2),
      POSTS,
      EMPTY_ROW,
    ],
    [
      EMPTY_ROW,
      "LPPLPPLPPPLPPL",
      ...repeat("P............P", 2),
      "L............L",
      ...repeat("P............P", 2),
      POSTS,
      EMPTY_ROW,
    ],
    // The beam round it and the ties across from post to post, under the
    // thatch's eaves
    [STAIRS_N, "LLLLLLLLLLLLLL", ...repeat(POSTS, 5), "LLLLLLLLLLLLLL", STAIRS_S],
    // The thatch, a course of thatch stairs in from the eaves each layer
    roofLayer(1),
    roofLayer(2),
    // ...and the ridge
    [...repeat(EMPTY_ROW, 3), STAIRS_N, THATCH, STAIRS_S, ...repeat(EMPTY_ROW, 3)],
  ],
  // Over the middle of the tack bay, in line with the way in
  origin: [8, 4],
};
