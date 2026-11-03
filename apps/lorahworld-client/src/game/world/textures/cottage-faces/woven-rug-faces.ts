// woven-rug-faces.ts
//
// The woven rug's faces: on top, cream weave inside a sage border and a
// rose frame, with a rose heart woven into the middle — a row of rugs is a
// runner of hearts; its edges show the sage border's weave, and its
// underside the plain straw backing.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

/** Cream weave: fine rows of straw, warp and weft. */
const CREAM_WEAVE: ISurfaceTextureRecipe = {
  seed: 0x5e6a,
  base: [246, 232, 202],
  contrast: 0.04,
  strata: { color: [228, 210, 174], period: 2 },
  flecks: [{ chance: 0.05, color: [252, 244, 224] }],
};

/** The sage border's weave, seen along the rug's edge. */
const SAGE_WEAVE: ISurfaceTextureRecipe = {
  seed: 0x5e6b,
  base: [150, 186, 132],
  contrast: 0.05,
  strata: { color: [126, 162, 110], period: 2 },
};

/** The plain straw backing underneath. */
const STRAW_BACKING: ISurfaceTextureRecipe = {
  seed: 0x5e6c,
  base: [214, 184, 118],
  contrast: 0.06,
  strata: { color: [192, 160, 96], period: 2 },
};

const RUG_PALETTE: SpritePalette = {
  g: [150, 186, 132, 255], // the sage border
  r: [232, 138, 148, 255], // the rose frame
  h: [226, 104, 124, 255], // the heart
  H: [242, 160, 172, 255], // the heart's highlight
};

/** The top: border, frame and heart over the cream weave (`.` lets it show). */
const RUG_TOP: readonly string[] = [
  "gggggggggggggggg",
  "g..............g",
  "g.rrrrrrrrrrrr.g",
  "g.r..........r.g",
  "g.r..........r.g",
  "g.r..hh..hh..r.g",
  "g.r.hHhhhhhh.r.g",
  "g.r.hhhhhhhh.r.g",
  "g.r..hhhhhh..r.g",
  "g.r...hhhh...r.g",
  "g.r....hh....r.g",
  "g.r..........r.g",
  "g.r..........r.g",
  "g.rrrrrrrrrrrr.g",
  "g..............g",
  "gggggggggggggggg",
];

export const WOVEN_RUG_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: SAGE_WEAVE },
  top: { recipe: CREAM_WEAVE, overlay: RUG_TOP, palette: RUG_PALETTE },
  bottom: { recipe: STRAW_BACKING },
};
