// Poppy: a scarlet cup of papery petals round a sooty heart, a nodding bud
// on a second stalk.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const POPPY_SPRITE: readonly string[] = [
  "................",
  "................",
  ".....rRRRr......",
  "....rRRRRRr.....",
  "....RRkKkRR.....",
  "....rRkkkRr.....",
  ".....rRRRr......",
  ".......s....b...",
  ".......s...bs...",
  ".......s...s....",
  "......Gs..s.....",
  ".....GGs.s......",
  ".......ss.......",
  ".......sG.......",
  ".......sGG......",
  "................",
];

export function renderPoppySprite(): IPixelImage {
  return rasterizeSprite(POPPY_SPRITE, {
    ...STEM_PALETTE,
    R: [226, 48, 30, 255],
    r: [178, 30, 24, 255],
    k: [34, 24, 26, 255],
    K: [74, 52, 70, 255],
    b: [120, 150, 60, 255],
  });
}
