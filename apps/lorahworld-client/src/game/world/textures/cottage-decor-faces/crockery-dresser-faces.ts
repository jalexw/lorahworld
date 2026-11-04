// crockery-dresser-faces.ts
//
// The crockery dresser's faces: a sage-painted frame round a cream back,
// three plates stood on edge along the top shelf — blue-and-white either
// side of a rose-sprigged one —, three teacups hung from brass hooks below
// it, and a cupboard of two sage doors with brass knobs at the foot; on
// top, a jug of daisies on the sage boards; underneath, plain boards.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const SAGE_BOARDS: ISurfaceTextureRecipe = {
  seed: 0x5a6e,
  base: [157, 184, 154],
  contrast: 0.06,
  strata: { color: [136, 164, 134], period: 4 },
  flecks: [
    { chance: 0.05, color: [176, 200, 172] },
    { chance: 0.04, color: [138, 162, 134] },
  ],
};

export const CROCKERY_DRESSER_PALETTE: SpritePalette = {
  F: [124, 154, 122, 255], // the sage frame
  d: [238, 228, 204, 255], // the cream back
  s: [146, 174, 142, 255], // the plate shelf
  b: [92, 128, 196, 255], // a blue-and-white plate's blue
  r: [228, 120, 146, 255], // a rose sprig
  w: [250, 248, 242, 255], // white china
  k: [204, 166, 84, 255], // a brass hook
  c: [246, 242, 234, 255], // a teacup
  C: [206, 198, 186, 255], // ...its foot in shade
  h: [226, 218, 204, 255], // ...its handle
  g: [170, 196, 166, 255], // a cupboard door
  f: [118, 146, 116, 255], // the doors' meeting stiles
  n: [214, 176, 92, 255], // a brass knob, and a daisy's eye
};

const CROCKERY_DRESSER_SIDE: readonly string[] = [
  "FFFFFFFFFFFFFFFF",
  "FddddddddddddddF",
  "FdbbdddrrdddbbdF",
  "FbwwbdrwwrdbwwbF",
  "FbwwbdrwwrdbwwbF",
  "FdbbdddrrdddbbdF",
  "FssssssssssssssF",
  "FdkddddkddddkddF",
  "FcrchdcbchdcrchF",
  "FccchdccchdccchF",
  "FdCddddCddddCddF",
  "FssssssssssssssF",
  "FggggggffggggggF",
  "FgggggnffngggggF",
  "FggggggffggggggF",
  "FFFFFFFFFFFFFFFF",
];

/** The top: a cream jug of daisies standing on the sage boards. */
const CROCKERY_DRESSER_TOP: readonly string[] = [
  "FFFFFFFFFFFFFFFF",
  "F..............F",
  "F..............F",
  "F...w.w........F",
  "F..wnwnw.......F",
  "F...wsw........F",
  "F....s.........F",
  "F...cccc.......F",
  "F..ccbbcc......F",
  "F..cccccch.....F",
  "F..cccccch.....F",
  "F...cccc.......F",
  "F..............F",
  "F..............F",
  "F..............F",
  "FFFFFFFFFFFFFFFF",
];

export const CROCKERY_DRESSER_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: SAGE_BOARDS, overlay: CROCKERY_DRESSER_SIDE, palette: CROCKERY_DRESSER_PALETTE },
  top: { recipe: SAGE_BOARDS, overlay: CROCKERY_DRESSER_TOP, palette: CROCKERY_DRESSER_PALETTE },
  bottom: { recipe: SAGE_BOARDS },
};
