// Rose: layered red petals, a thorny stem.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

const ROSE_SPRITE: readonly string[] = [
  "................",
  "......hRR.......",
  ".....hRRrR......",
  ".....RRrRRR.....",
  ".....RrRrRR.....",
  "......RRRr......",
  ".......rr.......",
  ".......s........",
  "......Gs........",
  ".....GGst.......",
  ".......sG.......",
  "......tsGG......",
  ".......s........",
  ".......s........",
  ".......s........",
  "................",
];

export function renderRoseSprite(): IPixelImage {
  return rasterizeSprite(ROSE_SPRITE, {
    ...STEM_PALETTE,
    R: [190, 24, 48, 255],
    r: [130, 12, 36, 255],
    h: [232, 78, 96, 255],
    t: [40, 90, 30, 255],
  });
}
