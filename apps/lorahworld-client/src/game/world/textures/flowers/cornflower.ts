// Cornflower: a ragged head of vivid blue florets round a dark violet eye.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const CORNFLOWER_SPRITE: readonly string[] = [
  "................",
  ".....b.b.b......",
  "....bBbBbBb.....",
  "...b.BBcBB.b....",
  "....bBcccBb.....",
  "...b.BBcBB.b....",
  "....bBbBbBb.....",
  ".....b.s.b......",
  ".......s........",
  ".......s........",
  "......Gs........",
  ".....G.s........",
  ".......sG.......",
  ".......s.G......",
  ".......s........",
  "................",
];

export function renderCornflowerSprite(): IPixelImage {
  return rasterizeSprite(CORNFLOWER_SPRITE, {
    ...STEM_PALETTE,
    b: [58, 98, 214, 255],
    B: [96, 146, 248, 255],
    c: [66, 38, 120, 255],
  });
}
