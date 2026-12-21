// village-green-model.ts
//
// The village green, layer by layer (see `../voxel-model.ts`): a little
// park thirteen blocks by eleven, open all round, under one great shade
// tree — an oak with roots spreading from its foot and a trunk four blocks
// high under a broad round crown nine blocks across. Benches of two chairs
// face it from either side, a gingham blanket is spread two by two in its
// shade with a picnic basket beside it, a bed of roses, tulips and daisies
// round a bush fills each corner, and a lantern post stands either side of
// the way in from the south. Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer, type TModelCell } from "./model-layers";

const COLS = 13 as const;
const ROWS = 11 as const;

/** The oak's trunk and the lantern posts, as [column, row]. */
const TRUNK: readonly TModelCell[] = [[6, 4]];
const LAMP_POSTS: readonly TModelCell[] = [[3, 9], [9, 9]];

/** A layer of the oak's crown (see `stampedLayer`), its trunk running up through it or not. */
function crownLayer(half_widths: readonly number[], core?: string): string[] {
  return stampedLayer(COLS, ROWS, [
    { char: "a", trunks: TRUNK, half_widths, ...(core ? { core } : {}) },
  ]);
}

export const VILLAGE_GREEN_MODEL: IVoxelModelSpec = {
  legend: {
    L: { block_type: "WOOD_LOG" },
    a: { block_type: "LEAVES" },
    B: { block_type: "BUSH" },
    r: { block_type: "ROSE" },
    t: { block_type: "TULIP" },
    d: { block_type: "DAISY" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    b: { block_type: "PICNIC_BLANKET" },
    u: { block_type: "PICNIC_BASKET" },
    f: { block_type: "OAK_FENCE" },
    l: { block_type: "LANTERN" },
    g: { block_type: "TALL_GRASS" },
  },
  layers: [
    // The beds in the corners, the tree's roots, the benches, the picnic, the lantern posts
    [
      "rtd.g.....dtr",
      "tBr.......rBt",
      "dr..........d",
      "......L......",
      ".>...LLL...<.",
      ".>.........<.",
      ".g......bb...",
      "........bb.g.",
      "dr.......u..d",
      "tBrf.....frBt",
      "rtd.......dtr",
    ],
    stampedLayer(COLS, ROWS, [{ char: "L", cells: TRUNK }, { char: "f", cells: LAMP_POSTS }]),
    stampedLayer(COLS, ROWS, [{ char: "L", cells: TRUNK }, { char: "l", cells: LAMP_POSTS }]),
    // The crown, spreading over the benches and rounding in to its top
    crownLayer([3, 3, 2, 1], "L"),
    crownLayer([4, 4, 3, 3, 1], "L"),
    crownLayer([4, 3, 3, 2], "L"),
    crownLayer([3, 2, 2, 1]),
    crownLayer([1, 1]),
  ],
};
