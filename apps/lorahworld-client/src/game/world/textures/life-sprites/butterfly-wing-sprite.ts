// butterfly-wing-sprite.ts
//
// A butterfly's right wing pair as a 16×16 sprite: the body down the left
// edge (the hinge the wing flaps about), the big forewing in the top rows
// (the front of the butterfly), the rounder hindwing below it, dark
// margins, a dark spot and a pale one. The fill is near white so each
// butterfly's own colour tints it while the margins and body stay dark;
// the effect draws the left wing as the same sprite turned over (see
// `world/life/butterflies/`).

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite, type SpritePalette } from "../sprite-raster";

export const BUTTERFLY_WING_SPRITE_ROWS: readonly string[] = [
  "beee............",
  "bewweee.........",
  "bewwwwweee......",
  "bewwwwwwwwee....",
  "bewwwwwwwwwwee..",
  "bewwwwwwwssppwe.",
  "bewwwwwwwsswwwe.",
  "bewwwwwwwwwwwe..",
  "beewwwwwwwweee..",
  "b.eeewwwwee.....",
  "bewwwwwwwe......",
  "bewwwwwswwe.....",
  "bewwwwwwwwe.....",
  "beewwwwwwe......",
  "b.eeewwee.......",
  "b....ee.........",
];

export const BUTTERFLY_WING_SPRITE_PALETTE: SpritePalette = {
  b: [44, 34, 30, 255], // the body
  e: [58, 44, 38, 255], // the dark margin
  w: [240, 240, 236, 255], // the wing, tinted per butterfly
  s: [52, 40, 36, 255], // a dark eye spot
  p: [255, 255, 250, 255], // a pale patch near the tip
};

export function renderButterflyWingSprite(): IPixelImage {
  return rasterizeSprite(BUTTERFLY_WING_SPRITE_ROWS, BUTTERFLY_WING_SPRITE_PALETTE);
}
