// legwear-sprites.ts
//
// The hotbar icons of the legwear beyond the cloth pants (see
// clothing-sprites.ts): the shorts, the leather and flared trousers and the
// three skirts, hand-drawn as 16×16 palette sprites. The dyeable pieces are
// light greys for the dye to multiply over; the leather trousers carry
// their own colours.

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite } from "./sprite-raster";
import { CLOTH_PALETTE } from "./cloth-palette";

const CLOTH_SHORTS_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "...kkkkkkkkkk...",
  "...cccccccccc...",
  "...cccccccccc...",
  "...ccccddcccc...",
  "...cccc..cccc...",
  "..ccccc..ccccc..",
  "..cccdc..cdccc..",
  "..ccccc..ccccc..",
  "..kkkkk..kkkkk..",
  "................",
  "................",
  "................",
  "................",
];

const LEATHER_TROUSERS_SPRITE: readonly string[] = [
  "................",
  "................",
  "....bbbbbbbb....",
  "....llllllll....",
  "....llllllll....",
  "....lllddlll....",
  "....lll..lll....",
  "....ltl..ltl....",
  "....lll..lll....",
  "....ltl..ltl....",
  ".....ll..ll.....",
  ".....tl..lt.....",
  ".....ll..ll.....",
  ".....dd..dd.....",
  "................",
  "................",
];

const FLARED_TROUSERS_SPRITE: readonly string[] = [
  "................",
  "................",
  "....kkkkkkkk....",
  "....cccccccc....",
  "....cccccccc....",
  "....cccddccc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....ccd..dcc....",
  "...cccc..cccc...",
  "...cccd..dccc...",
  "..ccccc..ccccc..",
  "..kkkkk..kkkkk..",
  "................",
  "................",
];

const PLEATED_SKIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "....kkkkkkkk....",
  "....cdccccdc....",
  "...ccdccccdcc...",
  "...cdcdccdcdc...",
  "..ccdcdccdcdcc..",
  "..cdccdccdccdc..",
  ".ccdccdccdccdcc.",
  ".dcdccdccdccdcd.",
  ".kkkkkkkkkkkkkk.",
  "................",
  "................",
  "................",
  "................",
];

const CLOTH_SKIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  "....kkkkkkkk....",
  "....cccccccc....",
  "....cccccccc....",
  "...cccccccccc...",
  "...ccccccccdc...",
  "...cdcccccccc...",
  "..ccccccccccdc..",
  "..cdcccccccccc..",
  "..ccccccccccdc..",
  ".ccdcccccccccdc.",
  ".cccccccccccccc.",
  ".kkkkkkkkkkkkkk.",
  "................",
  "................",
];

const LONG_SKIRT_SPRITE: readonly string[] = [
  "................",
  "....kkkkkkkk....",
  "....cccccccc....",
  "....cccdcccc....",
  "...ccccdccccc...",
  "...cccdcccdcc...",
  "...cccdcccdcc...",
  "..ccccdcccdccc..",
  "..cccdccccdccc..",
  "..cccdcccccdcc..",
  ".ccccdcccccdccc.",
  ".cccdccccccdccc.",
  ".kkkkkkkkkkkkkk.",
  ".kdkkkdkkkdkkkk.",
  "................",
  "................",
];

export function renderClothShortsSprite(): IPixelImage {
  return rasterizeSprite(CLOTH_SHORTS_SPRITE, CLOTH_PALETTE);
}

export function renderLeatherTrousersSprite(): IPixelImage {
  return rasterizeSprite(LEATHER_TROUSERS_SPRITE, {
    l: [104, 70, 38, 255], // tanned hide
    d: [76, 50, 26, 255], // shadow, the cuffs
    t: [62, 42, 22, 255], // stitching
    b: [48, 32, 18, 255], // the belt
  });
}

export function renderFlaredTrousersSprite(): IPixelImage {
  return rasterizeSprite(FLARED_TROUSERS_SPRITE, CLOTH_PALETTE);
}

export function renderPleatedSkirtSprite(): IPixelImage {
  return rasterizeSprite(PLEATED_SKIRT_SPRITE, CLOTH_PALETTE);
}

export function renderClothSkirtSprite(): IPixelImage {
  return rasterizeSprite(CLOTH_SKIRT_SPRITE, CLOTH_PALETTE);
}

export function renderLongSkirtSprite(): IPixelImage {
  // The darker band at the bottom is the hem trim
  return rasterizeSprite(LONG_SKIRT_SPRITE, CLOTH_PALETTE);
}

/** The legwear icons beyond the cloth pants, keyed by item type. */
export const LEGWEAR_SPRITES = {
  cloth_shorts: renderClothShortsSprite,
  leather_trousers: renderLeatherTrousersSprite,
  flared_trousers: renderFlaredTrousersSprite,
  pleated_skirt: renderPleatedSkirtSprite,
  cloth_skirt: renderClothSkirtSprite,
  long_skirt: renderLongSkirtSprite,
} as const satisfies Record<string, () => IPixelImage>;
