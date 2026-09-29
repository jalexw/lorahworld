// Edelweiss: a star of white felted bracts round a yellowish heart, on a
// woolly grey-green stem.

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";

const EDELWEISS_SPRITE: readonly string[] = [
  "................",
  "................",
  ".......w........",
  "....w.www.w.....",
  ".....wwwww......",
  "...wwwyYywww....",
  ".....wyyyw......",
  "....w.www.w.....",
  ".......w........",
  ".......e........",
  ".......e........",
  "......EeE.......",
  ".....EE.EE......",
  "....E..e..E.....",
  ".......e........",
  "................",
];

export function renderEdelweissSprite(): IPixelImage {
  return rasterizeSprite(EDELWEISS_SPRITE, {
    w: [242, 240, 232, 255],
    y: [214, 204, 120, 255],
    Y: [182, 170, 88, 255],
    e: [128, 156, 112, 255],
    E: [160, 186, 144, 255],
  });
}
