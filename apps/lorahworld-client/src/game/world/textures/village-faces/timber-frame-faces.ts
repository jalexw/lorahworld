// timber-frame-faces.ts
//
// The timber frame's faces: whitewashed plaster held in a frame of dark oak
// beams two pixels wide, braced corner to corner on the sides — so a wall
// of them reads as the old village's half-timbering, the beams doubling up
// where two panels meet like a sill on a head beam. On top, the beams
// round a plaster core; underneath, bare plaster, like every painted
// block's plain underside.

import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";
import { PLASTER_RECIPE } from "./plaster-recipe";

const BEAM_PALETTE: SpritePalette = {
  B: [112, 76, 50, 255], // a dark oak beam
  b: [86, 58, 38, 255], // the beam in shadow, at its outer edge
  h: [136, 96, 64, 255], // the brace catching the light
};

const SIZE = 16;

/** One face's beams: a two-pixel frame, and (on the sides) a brace from the lower left to the upper right. */
export function timberFrameOverlay(braced: boolean): string[] {
  return Array.from({ length: SIZE }, (_, y: number): string =>
    Array.from({ length: SIZE }, (_, x: number): string => {
      const ring: number = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y);
      if (ring === 0) {
        return "b";
      }
      if (ring === 1) {
        return "B";
      }
      if (braced && x + y === SIZE - 1) {
        return "h";
      }
      if (braced && x + y === SIZE) {
        return "B";
      }
      return ".";
    }).join(""),
  );
}

export const TIMBER_FRAME_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: PLASTER_RECIPE, overlay: timberFrameOverlay(true), palette: BEAM_PALETTE },
  top: { recipe: PLASTER_RECIPE, overlay: timberFrameOverlay(false), palette: BEAM_PALETTE },
  bottom: { recipe: PLASTER_RECIPE },
};
