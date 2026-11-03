// barrel-faces.ts
//
// The barrel's faces: oak staves standing side by side, a dark seam between
// each, bound by two iron hoops (a bright top edge, a shadowed bottom) on
// the sides; on top, the round lid inside an iron rim with a bung near its
// edge, the staves' dark ends in the corners; underneath, bare staves.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const STAVES: ISurfaceTextureRecipe = {
  seed: 0xba44,
  base: [178, 122, 74],
  contrast: 0.08,
  bark: { color: [130, 86, 52], period: 4 },
  flecks: [
    { chance: 0.05, color: [200, 146, 96] },
    { chance: 0.04, color: [150, 100, 60] },
  ],
};

const LID: ISurfaceTextureRecipe = {
  seed: 0xba45,
  base: [190, 136, 86],
  contrast: 0.07,
  strata: { color: [158, 108, 66], period: 4 },
  flecks: [{ chance: 0.05, color: [210, 160, 108] }],
};

const BARREL_PALETTE: SpritePalette = {
  I: [150, 148, 156, 255], // iron catching the light
  i: [96, 94, 104, 255], // the hoop
  k: [70, 66, 74, 255], // the hoop's shadowed edge
  d: [96, 64, 40, 255], // the staves' dark ends past the lid
  r: [140, 96, 58, 255], // the lid's edge, inside the rim
  g: [112, 76, 46, 255], // the bung
};

const SIZE = 16;

/** Two hoops round the staves, three pixels deep each. */
const HOOPS: readonly string[] = Array.from({ length: SIZE }, (_, y: number): string => {
  const row: string | undefined = ({ 2: "I", 3: "i", 4: "k", 11: "I", 12: "i", 13: "k" } as Record<number, string>)[y];
  return (row ?? ".").repeat(SIZE);
});

/** The lid: a disc in an iron rim, a bung near its edge, dark stave ends in the corners. */
const LID_OVERLAY: readonly string[] = Array.from({ length: SIZE }, (_, y: number): string =>
  Array.from({ length: SIZE }, (_, x: number): string => {
    const d: number = Math.hypot(x - 7.5, y - 7.5);
    if (d > 7.6) {
      return "d";
    }
    if (d > 6.4) {
      return y < 8 ? "I" : "i";
    }
    if (d > 5.6) {
      return "r";
    }
    if (x >= 10 && x <= 11 && y >= 4 && y <= 5) {
      return "g";
    }
    return ".";
  }).join(""),
);

export const BARREL_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: STAVES, overlay: HOOPS, palette: BARREL_PALETTE },
  top: { recipe: LID, overlay: LID_OVERLAY, palette: BARREL_PALETTE },
  bottom: { recipe: STAVES },
};
