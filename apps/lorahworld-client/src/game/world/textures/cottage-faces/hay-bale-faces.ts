// hay-bale-faces.ts
//
// The hay bale's faces: golden straw laid in strands along the sides with
// two bands of twisted twine round them, the straw's cut ends whorled on
// top with the twine crossing over, and plain packed straw underneath.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const STRAW_SIDE: ISurfaceTextureRecipe = {
  seed: 0x4a7b,
  base: [234, 198, 98],
  contrast: 0.08,
  strata: { color: [206, 162, 72], period: 3 },
  flecks: [
    { chance: 0.07, color: [250, 228, 146] }, // sunlit strands
    { chance: 0.04, color: [198, 152, 64] },
  ],
};

const STRAW_TOP: ISurfaceTextureRecipe = {
  seed: 0x4a7c,
  base: [240, 208, 112],
  contrast: 0.08,
  rings: { color: [214, 172, 80], spacing: 3, wobble: 0.8, rim: [218, 176, 84] },
  flecks: [{ chance: 0.05, color: [252, 232, 156] }],
};

const STRAW_BOTTOM: ISurfaceTextureRecipe = {
  seed: 0x4a7d,
  base: [214, 176, 86],
  contrast: 0.1,
  flecks: [
    { chance: 0.06, color: [236, 204, 120] },
    { chance: 0.05, color: [182, 142, 62] },
  ],
};

const TWINE_PALETTE: SpritePalette = {
  t: [168, 116, 70, 255], // the twine
  T: [128, 86, 52, 255], // its twist, in shadow
};

/** Two bands of twisted twine running up a side (and over the top). */
const TWINE_BANDS: readonly string[] = Array.from({ length: 16 }, (_, row: number): string =>
  row % 2 === 0 ? "...tT......tT..." : "...Tt......Tt...",
);

export const HAY_BALE_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: STRAW_SIDE, overlay: TWINE_BANDS, palette: TWINE_PALETTE },
  top: { recipe: STRAW_TOP, overlay: TWINE_BANDS, palette: TWINE_PALETTE },
  bottom: { recipe: STRAW_BOTTOM },
};
