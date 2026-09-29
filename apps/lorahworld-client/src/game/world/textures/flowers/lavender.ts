// Lavender: three slender stems, each topped with a spike of purple buds.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const LAVENDER_SPRITE: readonly string[] = [
  "................",
  "....l.....l.....",
  "....L..l..L.....",
  "...lLl.L.lLl....",
  "....L.lLl.L.....",
  "...lLl.L.lLl....",
  "....L.lLl.L.....",
  "....s..L..s.....",
  "....s..s..s.....",
  ".....s.s.s......",
  ".....s.s.s......",
  "......sss.......",
  "......GsG.......",
  ".....GG.GG......",
  "................",
  "................",
];

export function renderLavenderSprite(): IPixelImage {
  return rasterizeSprite(LAVENDER_SPRITE, {
    ...STEM_PALETTE,
    l: [178, 142, 222, 255],
    L: [128, 88, 186, 255],
  });
}
