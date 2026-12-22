// orchard-model.ts
//
// The orchard, layer by layer (see `../voxel-model.ts`): seven small fruit
// trees planted in staggered rows — apple trees along the back and the
// front, two cherries in blossom between them — inside an oak fence
// thirteen blocks by eleven, entered by a gate in the middle of its south
// side between two lantern posts. Every tree is a trunk two blocks high
// under a compact round crown three blocks across, with grass between and
// berry bushes along the rows; a picking basket stands under the tree by
// the gate and a barrel for the fruit in the corner. The middle column is
// kept open from the gate to the heart of the orchard. Columns run west to
// east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";
import { stampedLayer, type TModelCell } from "./model-layers";

const COLS = 13 as const;
const ROWS = 11 as const;

/** The trunks, as [column, row]: an 'L' (apple) or 'K' (cherry) in the ground layer. */
const APPLE_TREES: readonly TModelCell[] = [[2, 2], [6, 2], [10, 2], [2, 8], [10, 8]];
const CHERRY_TREES: readonly TModelCell[] = [[4, 5], [8, 5]];

/** One layer of every tree's crown, with its trunk running up through it or not. */
function crownsLayer(half_widths: readonly number[], trunk: boolean): string[] {
  return stampedLayer(COLS, ROWS, [
    { char: "a", trunks: APPLE_TREES, half_widths, ...(trunk ? { core: "L" } : {}) },
    { char: "k", trunks: CHERRY_TREES, half_widths, ...(trunk ? { core: "K" } : {}) },
  ]);
}

export const ORCHARD_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "OAK_FENCE" },
    L: { block_type: "WOOD_LOG" },
    a: { block_type: "LEAVES" },
    K: { block_type: "CHERRY_LOG" },
    k: { block_type: "CHERRY_LEAVES" },
    b: { block_type: "BERRY_BUSH" },
    u: { block_type: "PICNIC_BASKET" },
    R: { block_type: "BARREL" },
    l: { block_type: "LANTERN" },
    g: { block_type: "TALL_GRASS" },
    d: { block_type: "DAISY" },
    o: { block_type: "DANDELION" },
  },
  layers: [
    // The fence and its gate, the trunks, the bushes along the rows
    [
      "fffffffffffff",
      "f...g....o..f",
      "f.L.b.L.b.L.f",
      "f.....d....gf",
      "fg..........f",
      "fb..K...K..bf",
      "f..........of",
      "f.d.......g.f",
      "f.L.b...b.L.f",
      "fg.u.......Rf",
      "ffffff.ffffff",
    ],
    // The trunks, the lanterns on the gate's posts
    stampedLayer(COLS, ROWS, [
      { char: "L", cells: APPLE_TREES },
      { char: "K", cells: CHERRY_TREES },
      { char: "l", cells: [[5, 10], [7, 10]] },
    ]),
    // The crowns: narrow, full, and narrow again at the top
    crownsLayer([1, 0], true),
    crownsLayer([1, 1], true),
    crownsLayer([1, 0], false),
  ],
};
