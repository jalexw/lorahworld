// Bluebell: an arching stem of drooping bells.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const BLUEBELL_SPRITE: readonly string[] = [
  "................",
  "..........sss...",
  ".........s...s..",
  "........s.....s.",
  ".......s..b...b.",
  "......s..bBb.bBb",
  "......s..bbb.bbb",
  "......s..b.b.b.b",
  ".....bs.........",
  "....bBbs........",
  "....bbb.s.......",
  "....b.b.s.......",
  "...G....s..G....",
  "...GG...s.GG....",
  "....GG..s.G.....",
  "........s.......",
];

export function renderBluebellSprite(): IPixelImage {
  return rasterizeSprite(BLUEBELL_SPRITE, {
    ...STEM_PALETTE,
    b: [88, 100, 210, 255],
    B: [134, 152, 236, 255],
  });
}
