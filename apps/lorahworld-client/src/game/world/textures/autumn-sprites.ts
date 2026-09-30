// autumn-sprites.ts
//
// The hotbar icon of the pumpkin (the block draws as a 3D pumpkin in the
// world — see `blocks/pumpkin-geometry.ts`), hand-drawn as a 16×16 palette
// sprite: a squat, ribbed orange pumpkin, lit from the upper left, with
// its curling stem and a leaf on top. The palette matches the block's
// vertex colours.

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const PUMPKIN_SPRITE: readonly string[] = [
  "................",
  "................",
  "........SS......",
  ".......S..ll....",
  ".......Slll.....",
  "....eeeSeee.....",
  "..eOOdhOOdOOe...",
  ".eOOdOhhOOdOOe..",
  "eOOhdOhOOOdOOOe.",
  "eOOhdOOOOOdOOOe.",
  "eOOOdOOOOOdOOOe.",
  "eOOOdOOOOOdOOOe.",
  ".eOOdOOOOOdOOe..",
  "..eOOdOOOdOOe...",
  "....eeeeeee.....",
  "................",
];

export const PUMPKIN_PALETTE: SpritePalette = {
  O: [228, 124, 32, 255], // the rind
  h: [250, 178, 80, 255], // rind, catching the light
  d: [168, 76, 18, 255], // the grooves between the ribs
  e: [136, 58, 14, 255], // the shaded edge
  S: [96, 104, 44, 255], // the stem
  l: [80, 140, 48, 255], // the leaf
};

/** The autumn forests' icons derived from sprites, by item type id. */
export const AUTUMN_SPRITES = {
  pumpkin: (): IPixelImage => rasterizeSprite(PUMPKIN_SPRITE, PUMPKIN_PALETTE),
} as const;
