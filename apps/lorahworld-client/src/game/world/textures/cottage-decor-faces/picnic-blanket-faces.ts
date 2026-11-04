// picnic-blanket-faces.ts
//
// The picnic blanket's faces: on top, red-and-white gingham — two-pixel
// bands of red crossing both ways, deep red where they cross, a pinker red
// where one runs alone, white between —, its edges red, and its underside
// a plain cream backing.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const RED_EDGE: ISurfaceTextureRecipe = {
  seed: 0x6a61,
  base: [214, 82, 90],
  contrast: 0.05,
  strata: { color: [192, 64, 74], period: 2 },
};

const CREAM_BACKING: ISurfaceTextureRecipe = {
  seed: 0x6a62,
  base: [246, 236, 214],
  contrast: 0.04,
  strata: { color: [230, 218, 192], period: 2 },
};

export const PICNIC_BLANKET_PALETTE: SpritePalette = {
  R: [196, 52, 64, 255], // where the red bands cross
  r: [236, 128, 134, 255], // where one runs alone
  w: [252, 246, 238, 255], // white between
};

/** The gingham: bands two pixels wide, every other pair of rows and columns. */
export function ginghamTop(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = "";
    for (let x = 0; x < 16; x++) {
      const across: boolean = Math.floor(y / 2) % 2 === 0;
      const down: boolean = Math.floor(x / 2) % 2 === 0;
      row += across && down ? "R" : across || down ? "r" : "w";
    }
    rows.push(row);
  }
  return rows;
}

export const PICNIC_BLANKET_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: RED_EDGE },
  top: { recipe: CREAM_BACKING, overlay: ginghamTop(), palette: PICNIC_BLANKET_PALETTE },
  bottom: { recipe: CREAM_BACKING },
};
