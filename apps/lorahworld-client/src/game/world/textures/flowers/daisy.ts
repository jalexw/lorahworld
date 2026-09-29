// Daisies: a little cluster of white heads with yellow hearts.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const DAISY_SPRITE: readonly string[] = [
  "................",
  "................",
  "...www....www...",
  "..wwyww..wwyww..",
  "...www....www...",
  "....s......s....",
  "....s..www.s....",
  "....s.wwyww.s...",
  ".....s.www.s....",
  ".....s..s..s....",
  "......s.s.s.....",
  ".......sss......",
  "........s.......",
  "......GGs.G.....",
  "........sGG.....",
  "................",
];

export function renderDaisySprite(): IPixelImage {
  return rasterizeSprite(DAISY_SPRITE, {
    ...STEM_PALETTE,
    w: [240, 240, 232, 255],
    y: [244, 206, 62, 255],
  });
}
