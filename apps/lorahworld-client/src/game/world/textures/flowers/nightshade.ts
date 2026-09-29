// Nightshade: a curling stem hung with three drooping violet flowers, their
// yellow beaks pointing down, over a cluster of glossy black berries.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const NIGHTSHADE_SPRITE: readonly string[] = [
  "................",
  "................",
  ".....sssss......",
  "....s..s..s.....",
  "...s...s...s....",
  "..vVv.vVv.vVv...",
  "..vvv.vvv.vvv...",
  "...y...y...y....",
  ".......s........",
  "....kk.s........",
  "...kKk.s.kk.....",
  "....k.ss.kK.....",
  ".......s.s......",
  ".....GGs........",
  ".......sGG......",
  "................",
];

export function renderNightshadeSprite(): IPixelImage {
  return rasterizeSprite(NIGHTSHADE_SPRITE, {
    ...STEM_PALETTE,
    v: [106, 48, 146, 255],
    V: [152, 94, 204, 255],
    y: [240, 212, 64, 255],
    k: [26, 20, 32, 255],
    K: [84, 72, 104, 255],
  });
}
