// crate-faces.ts
//
// The packing crate's faces: pale boards held in a darker frame two pixels
// wide and crossed corner to corner on the sides, iron nail heads in the
// frame's corners and where the braces meet. On top, the frame nailed down
// over the lid's boards, left unbraced; underneath, bare boards.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const CRATE_BOARDS: ISurfaceTextureRecipe = {
  seed: 0xc7a7,
  base: [214, 174, 120],
  contrast: 0.07,
  flecks: [
    { chance: 0.05, color: [232, 198, 148] }, // pale grain
    { chance: 0.05, color: [186, 144, 94] }, // dark grain
  ],
  bricks: { mortar: [138, 98, 62], course: 4, length: 16, shade: 0.06 },
};

const CRATE_PALETTE: SpritePalette = {
  F: [172, 118, 70, 255], // the frame, lit
  f: [152, 102, 60, 255], // the frame
  e: [116, 76, 46, 255], // its edge, and the shadow it throws on the boards
  n: [84, 78, 82, 255], // an iron nail head
};

const SIZE = 16;
const LAST = SIZE - 1;

/** The key of the crossed braces at (x, y), each two pixels wide: the falling one lies over the rising. */
function braceKey(x: number, y: number): string | null {
  if (x === y || x === y + 1) {
    return "F";
  }
  return x + y === LAST || x + y === LAST - 1 ? "f" : null;
}

/** One face's joinery: the frame, its nails, and (on the sides) the crossed braces. */
export function crateOverlay(braced: boolean): string[] {
  return Array.from({ length: SIZE }, (_, y: number): string =>
    Array.from({ length: SIZE }, (_, x: number): string => {
      const ring: number = Math.min(x, y, LAST - x, LAST - y);
      const corner: boolean = (x === 1 || x === LAST - 1) && (y === 1 || y === LAST - 1);
      const hub: boolean = braced && x === 8 && y === 7;
      if (corner || hub) {
        return "n";
      }
      if (ring === 0) {
        return x === LAST || y === LAST ? "e" : "F";
      }
      if (ring === 1) {
        return "f";
      }
      const brace: string | null = braced ? braceKey(x, y) : null;
      if (brace) {
        return brace;
      }
      // The shadow under the frame's top rail
      return y === 2 ? "e" : ".";
    }).join(""),
  );
}

export const CRATE_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: CRATE_BOARDS, overlay: crateOverlay(true), palette: CRATE_PALETTE },
  top: { recipe: CRATE_BOARDS, overlay: crateOverlay(false), palette: CRATE_PALETTE },
  bottom: { recipe: CRATE_BOARDS },
};
