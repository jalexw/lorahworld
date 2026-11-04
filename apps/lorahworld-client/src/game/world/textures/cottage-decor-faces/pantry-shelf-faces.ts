// pantry-shelf-faces.ts
//
// The pantry shelf's faces: an oak frame round two shelves of jars of
// preserves — strawberry jam, golden honey, pickled cucumbers and plum —
// each with a glint on its glass, a cream label and a lid tied down with
// red-and-white gingham, and a gingham trim along the foot; on top, framed
// boards with a folded gingham cloth and a pot of honey; underneath, plain
// boards.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const PANTRY_BOARDS: ISurfaceTextureRecipe = {
  seed: 0x9a47,
  base: [176, 128, 86],
  contrast: 0.08,
  strata: { color: [140, 98, 62], period: 4 },
  flecks: [
    { chance: 0.05, color: [198, 154, 108] },
    { chance: 0.04, color: [150, 106, 68] },
  ],
};

export const PANTRY_SHELF_PALETTE: SpritePalette = {
  F: [132, 92, 58, 255], // the oak frame
  d: [96, 66, 44, 255], // the back of the shelves in shadow
  s: [176, 128, 82, 255], // a shelf board
  r: [214, 74, 84, 255], // a lid's gingham: red...
  W: [250, 244, 234, 255], // ...and white
  w: [250, 236, 236, 255], // a glint on the glass
  l: [246, 234, 206, 255], // a cream label
  j: [204, 52, 70, 255], // strawberry jam, and in shade
  J: [150, 30, 48, 255],
  h: [244, 180, 54, 255], // honey
  H: [204, 132, 30, 255],
  p: [132, 172, 78, 255], // pickles
  P: [92, 128, 52, 255],
  u: [146, 84, 156, 255], // plum
  U: [104, 56, 116, 255],
};

/** A side: two shelves of jars, the gingham trim along the foot. */
const PANTRY_SHELF_SIDE: readonly string[] = [
  "FFFFFFFFFFFFFFFF",
  "FddddddddddddddF",
  "FdrWrdWrWdrWrddF",
  "FdwjjdwhhdwpprWF",
  "FdjljdhlhdplpuuF",
  "FdJJJdHHHdPPPUUF",
  "FssssssssssssssF",
  "FddddddddddddddF",
  "FdWrWdrWrddddddF",
  "FdwuudwjjdrWrddF",
  "FduludjljdwhhrWF",
  "FduuudjjjdhlhwpF",
  "FdUUUdJJJdHHHPPF",
  "FssssssssssssssF",
  "FrWrWrWrWrWrWrWF",
  "FFFFFFFFFFFFFFFF",
];

/** The top: framed boards, a folded gingham cloth and a pot of honey. */
const PANTRY_SHELF_TOP: readonly string[] = [
  "FFFFFFFFFFFFFFFF",
  "F..............F",
  "F..rWrWrW......F",
  "F..WrWrWr......F",
  "F..rWrWrW......F",
  "F..WrWrWr......F",
  "F..............F",
  "F..........rW..F",
  "F.........whhh.F",
  "F.........hlhh.F",
  "F.........HHHH.F",
  "F..............F",
  "F..............F",
  "F..............F",
  "F..............F",
  "FFFFFFFFFFFFFFFF",
];

export const PANTRY_SHELF_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: PANTRY_BOARDS, overlay: PANTRY_SHELF_SIDE, palette: PANTRY_SHELF_PALETTE },
  top: { recipe: PANTRY_BOARDS, overlay: PANTRY_SHELF_TOP, palette: PANTRY_SHELF_PALETTE },
  bottom: { recipe: PANTRY_BOARDS },
};
