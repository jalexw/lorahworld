// Sunflower: a broad golden head packed with dark seeds.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const SUNFLOWER_SPRITE: readonly string[] = [
  ".....yYyYy......",
  "....YycccyY.....",
  "....ycCCCcy.....",
  "....ycCcCcy.....",
  "....ycCCCcy.....",
  "....YycccyY.....",
  ".....yYyYy......",
  ".......s........",
  ".......s........",
  "....GGGs........",
  "...GGGGs........",
  ".......sGGGG....",
  ".......sGGG.....",
  ".......s........",
  ".......s........",
  "................",
];

export function renderSunflowerSprite(): IPixelImage {
  return rasterizeSprite(SUNFLOWER_SPRITE, {
    ...STEM_PALETTE,
    y: [244, 196, 40, 255],
    Y: [252, 222, 90, 255],
    c: [80, 50, 20, 255],
    C: [112, 72, 30, 255],
  });
}
