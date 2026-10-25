// falling-leaf-sprites.ts
//
// What drifts down from the autumn trees and the cherry groves, as one
// 16×8 atlas: a pointed leaf with its midrib and stem on the left half, a
// notched cherry petal on the right. Both near white, so each falling leaf
// takes its own colour (scarlet, amber, gold, pink) from the effect; the
// effect's two meshes map their quads onto one half each (see
// `world/life/falling-leaves/`).

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite, type SpritePalette } from "../sprite-raster";

/** A leaf turned on the diagonal, stem at the bottom left. */
export const FALLING_LEAF_SPRITE_ROWS: readonly string[] = [
  "....fff.",
  "...ffvfe",
  "..ffvffe",
  ".ffvffe.",
  ".fvffe..",
  "ffvfe...",
  ".vfe....",
  "v.......",
];

/** A cherry petal: rounded, notched at its tip, paler at its heart. */
export const FALLING_PETAL_SPRITE_ROWS: readonly string[] = [
  "........",
  ".pp..pp.",
  "pppppppp",
  "ppphhppp",
  "pphhhhpp",
  ".pphhpp.",
  "..pppp..",
  "...pp...",
];

const FALLING_FOLIAGE_PALETTE: SpritePalette = {
  f: [236, 236, 232, 255], // the leaf
  e: [200, 198, 192, 255], // its shaded edge
  v: [160, 150, 140, 255], // the midrib and stem
  p: [238, 236, 236, 255], // the petal
  h: [255, 255, 255, 255], // the petal's pale heart
};

/** The atlas's halves along u: the leaf, then the petal. */
export const FALLING_LEAF_ATLAS_U: readonly [number, number] = [0, 0.5];
export const FALLING_PETAL_ATLAS_U: readonly [number, number] = [0.5, 1];

/** The leaf and the petal side by side in one image. */
export function renderFallingFoliageAtlas(): IPixelImage {
  const rows: string[] = FALLING_LEAF_SPRITE_ROWS.map(
    (leaf, y): string => leaf + FALLING_PETAL_SPRITE_ROWS[y]!,
  );
  return rasterizeSprite(rows, FALLING_FOLIAGE_PALETTE);
}
