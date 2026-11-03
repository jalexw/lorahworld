// hearth-dish-sprites.ts
//
// The hotbar icons of the later campfire dishes (beside cooking-sprites.ts,
// which spreads them in): a joint of roast meat browned and glazed on its
// bone, and a round honey cake with the honey running down its sides and a
// berry on top — 16×16 palette sprites in the held models' colours
// (cooking-palette.ts).

import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import {
  HONEY_CAKE_BERRY_COLOR,
  HONEY_CAKE_COLOR,
  HONEY_CAKE_DARK_COLOR,
  HONEY_GLAZE_COLOR,
  HONEY_GLAZE_LIGHT_COLOR,
  ROAST_BONE_COLOR,
  ROAST_BONE_DARK_COLOR,
  ROAST_MEAT_COLOR,
  ROAST_MEAT_DARK_COLOR,
  ROAST_MEAT_GLAZE_COLOR,
} from "./cooking-palette";

/** An opaque palette colour from a `#rrggbb` hex. */
function hex(color: string): RGBA {
  return [
    parseInt(color.slice(1, 3), 16),
    parseInt(color.slice(3, 5), 16),
    parseInt(color.slice(5, 7), 16),
    255,
  ];
}

const ROAST_MEAT_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....gggg.......",
  "...ggmmmmgg.....",
  "..gmmmgmmmmd....",
  "..mmmmmmmgmd....",
  "..mmgmmmmmmdd...",
  "..dmmmmmmmddd...",
  "...dmmmmmddd....",
  "....ddddddbb....",
  "..........bBb...",
  "..........bBBb..",
  "...........bBb..",
  "............bb..",
  "................",
];

const ROAST_MEAT_PALETTE: SpritePalette = {
  g: hex(ROAST_MEAT_GLAZE_COLOR), // the glazed, crackling skin catching the light
  m: hex(ROAST_MEAT_COLOR), // the browned joint
  d: hex(ROAST_MEAT_DARK_COLOR), // charred where it turned on the spit
  b: hex(ROAST_BONE_DARK_COLOR), // the bone in shade
  B: hex(ROAST_BONE_COLOR), // the bone
};

const HONEY_CAKE_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  ".......bb.......",
  "......bBBb......",
  "....lllbblll....",
  "...lyyyyyyyyy...",
  "...cyccyccyccd..",
  "...cyccccccydd..",
  "...ccccccccddd..",
  "...dccccccdddd..",
  "....dddddddd....",
  "................",
  "................",
  "................",
];

const HONEY_CAKE_PALETTE: SpritePalette = {
  b: hex(HONEY_CAKE_BERRY_COLOR), // the berry pressed on top
  B: [240, 112, 132, 255], // its shine
  l: hex(HONEY_GLAZE_LIGHT_COLOR), // the glaze catching the light
  y: hex(HONEY_GLAZE_COLOR), // the honey, running down the sides
  c: hex(HONEY_CAKE_COLOR), // the golden crumb
  d: hex(HONEY_CAKE_DARK_COLOR), // browner where it baked on the stone
};

/** The later dishes' icons, by item type id (spread into COOKING_SPRITES). */
export const HEARTH_DISH_SPRITES = {
  roast_meat: (): IPixelImage => rasterizeSprite(ROAST_MEAT_SPRITE, ROAST_MEAT_PALETTE),
  honey_cake: (): IPixelImage => rasterizeSprite(HONEY_CAKE_SPRITE, HONEY_CAKE_PALETTE),
} as const;
