// cooking-sprites.ts
//
// The hotbar icons of the campfire's dishes (see
// @lorahworld/common/Inventory's cooking-item-types), hand-drawn as 16×16
// palette sprites in the held models' colours (cooking-palette.ts): a
// crusty loaf with three scores, a fluted berry tart glazed with honey, a
// slice of pumpkin pie with a dollop of cream, and a wooden bowl of stew
// with a red mushroom cap in it — and, from hearth-dish-sprites.ts, roast
// meat on the bone and a honey cake.

import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import {
  BREAD_CRUMB_COLOR,
  BREAD_CRUST_COLOR,
  BREAD_CRUST_DARK_COLOR,
  PASTRY_COLOR,
  PASTRY_DARK_COLOR,
  PIE_CREAM_COLOR,
  PIE_FILLING_COLOR,
  PIE_FILLING_DARK_COLOR,
  STEW_BOWL_COLOR,
  STEW_BOWL_DARK_COLOR,
  STEW_COLOR,
  STEW_MUSHROOM_COLOR,
  STEW_MUSHROOM_SPOT_COLOR,
  TART_BERRY_COLOR,
  TART_GLAZE_COLOR,
} from "./cooking-palette";
import { HEARTH_DISH_SPRITES } from "./hearth-dish-sprites";
import { renderGrilledFishSprite } from "./fishing-sprites";

/** An opaque palette colour from a `#rrggbb` hex. */
function hex(color: string): RGBA {
  return [
    parseInt(color.slice(1, 3), 16),
    parseInt(color.slice(3, 5), 16),
    parseInt(color.slice(5, 7), 16),
    255,
  ];
}

const BREAD_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "......hhhh......",
  "....hhccmchh....",
  "...hccmcccmcch..",
  "..hcmcccmcccmcd.",
  "..cccccccccccdd.",
  "..dcccccccccddd.",
  "...ddddddddddd..",
  "................",
  "................",
  "................",
  "................",
];

const BREAD_PALETTE: SpritePalette = {
  h: [240, 196, 120, 255], // the crust, catching the light
  c: hex(BREAD_CRUST_COLOR),
  d: hex(BREAD_CRUST_DARK_COLOR),
  m: hex(BREAD_CRUMB_COLOR), // the crumb showing in a score
};

const BERRY_TART_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  ".....pppppp.....",
  "...ppbBbbBbbpp..",
  "..pbbBbbbbBbbbp.",
  "..pbbbbBbbbbBbp.",
  "...ppbbbbbbbpp..",
  "..PpppppppppppP.",
  "..PpPpPpPpPpPpP.",
  "...PPPPPPPPPPP..",
  "................",
  "................",
  "................",
];

const BERRY_TART_PALETTE: SpritePalette = {
  p: hex(PASTRY_COLOR),
  P: hex(PASTRY_DARK_COLOR), // the fluted crust's shadows
  b: hex(TART_BERRY_COLOR),
  B: hex(TART_GLAZE_COLOR), // the honey glaze catching the light
};

const PUMPKIN_PIE_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "..........cc....",
  ".........cWWc...",
  "......oooooooPP.",
  "...ooooooooooPP.",
  ".ooooooooooooPP.",
  ".OOOOOOOOOOOOPP.",
  ".kkkkkkkkkkkkkk.",
  "................",
  "................",
  "................",
  "................",
];

const PUMPKIN_PIE_PALETTE: SpritePalette = {
  o: hex(PIE_FILLING_COLOR),
  O: hex(PIE_FILLING_DARK_COLOR), // the filling's cut side
  P: hex(PASTRY_COLOR), // the raised crust at the slice's back
  k: hex(PASTRY_DARK_COLOR), // the crust under it
  W: hex(PIE_CREAM_COLOR), // the dollop of cream
  c: [236, 224, 206, 255], // the cream in shade
};

const MUSHROOM_STEW_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "........rrr.....",
  ".......rwrrw....",
  "..sssssrrrrsss..",
  ".BsSssssssSsssB.",
  ".bBBBBBBBBBBBBb.",
  "..bbbbbbbbbbbb..",
  "...bbbbbbbbbbd..",
  "....dddddddd....",
  ".....dddddd.....",
  "................",
  "................",
];

const MUSHROOM_STEW_PALETTE: SpritePalette = {
  r: hex(STEW_MUSHROOM_COLOR),
  w: hex(STEW_MUSHROOM_SPOT_COLOR),
  s: hex(STEW_COLOR),
  S: [214, 150, 92, 255], // the stew, glistening
  B: [196, 146, 98, 255], // the bowl's rim
  b: hex(STEW_BOWL_COLOR),
  d: hex(STEW_BOWL_DARK_COLOR),
};

/** The dishes' icons, by item type id. */
export const COOKING_SPRITES = {
  bread: (): IPixelImage => rasterizeSprite(BREAD_SPRITE, BREAD_PALETTE),
  berry_tart: (): IPixelImage => rasterizeSprite(BERRY_TART_SPRITE, BERRY_TART_PALETTE),
  pumpkin_pie: (): IPixelImage => rasterizeSprite(PUMPKIN_PIE_SPRITE, PUMPKIN_PIE_PALETTE),
  mushroom_stew: (): IPixelImage => rasterizeSprite(MUSHROOM_STEW_SPRITE, MUSHROOM_STEW_PALETTE),
  // Roast meat and the honey cake (hearth-dish-sprites.ts)
  ...HEARTH_DISH_SPRITES,
  // Grilled fish: a fish of the catch, browned on the fire (fishing-sprites.ts)
  grilled_fish: renderGrilledFishSprite,
} as const;
