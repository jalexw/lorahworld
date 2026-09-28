// food-sprites.ts
//
// The hotbar icon of the meat the world's animals drop (see
// @lorahworld/common/Combat's animal-mob-types), hand-drawn as a 16×16
// palette sprite like the tools: a plump drumstick, the meat up and right,
// its bone poking out below and left with a knuckle at the end. The palette
// matches the 3D model (`game/items/MeatModel.tsx`).

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const MEAT_SPRITE: readonly string[] = [
  "................",
  ".......eeeee....",
  ".....eeMMMMMe...",
  "....eMMhhMMMMe..",
  "....eMhhMMMMMe..",
  "...eMMhMMMMMMde.",
  "...eMMMMMMMMMde.",
  "...eMMMMMMMMdde.",
  "....eMMMMMMdde..",
  "....eedMMddde...",
  "....bweeeeee....",
  "...bww..........",
  "..bww...........",
  ".wwwb...........",
  ".www............",
  "..w.............",
];

export const MEAT_PALETTE: SpritePalette = {
  M: [168, 72, 52, 255], // the meat
  h: [214, 128, 104, 255], // meat, catching the light
  d: [118, 44, 34, 255], // meat, the shaded side
  e: [86, 36, 28, 255], // the browned edge
  w: [238, 228, 204, 255], // bone
  b: [190, 176, 148, 255], // bone, shaded
};

/** The food icons derived from sprites, by item type id. */
export const FOOD_SPRITES = {
  meat: (): IPixelImage => rasterizeSprite(MEAT_SPRITE, MEAT_PALETTE),
} as const;
