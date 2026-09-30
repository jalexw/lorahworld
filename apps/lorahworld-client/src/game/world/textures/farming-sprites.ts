// farming-sprites.ts
//
// The hotbar icons of the farming kit (see @lorahworld/common/Farming),
// hand-drawn as 16×16 palette sprites like the tools and the food: the hoe,
// a scatter of wheat seeds, a sheaf of wheat, a pot of honey — and the bee
// hive, whose icon is the front of a full hive, honey and all. The palettes
// match the 3D models in `game/items/` (HoeModel, SeedsModel, WheatModel,
// HoneyModel), so a held item looks like its icon.

import { BEE_HIVE_GROWTH_STAGES } from "@lorahworld/common/Blocks";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { renderBeeHiveFace } from "./bee-hive-textures";

const HOE_SPRITE: readonly string[] = [
  "................",
  "...........bbbb.",
  "..........bBBBB.",
  "..........bB....",
  ".........lw.....",
  "........lwd.....",
  "........wd......",
  ".......wd.......",
  "......wd........",
  ".....wd.........",
  "....wd..........",
  "...wd...........",
  "..wd............",
  ".wd.............",
  ".d..............",
  "................",
];

export const HOE_PALETTE: SpritePalette = {
  w: [150, 104, 56, 255], // the handle
  d: [110, 72, 36, 255], // handle, shaded
  l: [92, 74, 46, 255], // the lashing
  b: [118, 118, 124, 255], // the iron blade
  B: [170, 172, 178, 255], // the blade's bright edge
};

const WHEAT_SEEDS_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "......sS........",
  "...sS.dS...sS...",
  "...dS.....Sd....",
  "........sS......",
  ".....sS.dS..sS..",
  "..sS.dS.....dS..",
  "..dS......sS....",
  "......sS..dS....",
  "......dS........",
  "................",
  "................",
];

export const WHEAT_SEEDS_PALETTE: SpritePalette = {
  s: [214, 178, 96, 255], // a seed
  S: [240, 212, 138, 255], // seed, catching the light
  d: [168, 128, 58, 255], // seed, shaded
};

const WHEAT_SPRITE: readonly string[] = [
  "......Y..Y......",
  ".....YyYYyY.Y...",
  "...Y.ybYybYYyY..",
  "..YyYYyYYyYybY..",
  "..ybY.y.Yy.YyY..",
  "..YyY.y.y..y.y..",
  "...y..y.y.y..y..",
  "....y.y.y.y.y...",
  ".....yyyyyy.....",
  ".....rrrrrr.....",
  ".....yyyyyy.....",
  "....y.y.yy.y....",
  "...y..y.y.y.y...",
  "..y..y..y..y.y..",
  "..o..o..o..o.o..",
  "................",
];

export const WHEAT_PALETTE: SpritePalette = {
  y: [214, 182, 72, 255], // straw
  Y: [244, 216, 112, 255], // ears, sunlit
  b: [168, 118, 42, 255], // grain
  o: [150, 112, 42, 255], // cut ends
  r: [150, 64, 44, 255], // the twine binding the sheaf
};

const HONEY_SPRITE: readonly string[] = [
  "................",
  "................",
  ".....hhhhhh.....",
  "....hHHHHHHh....",
  "....cccccccc....",
  "...cCyyyyyyCc...",
  "...cyYyyyyyyc...",
  "..cCyYyyyyyyCc..",
  "..cCyyyyyyyyCc..",
  "..cCyyyyyyyyCc..",
  "..cCyyyyyyyyCc..",
  "...cCyyyyyyCc...",
  "...cCCyyyyCCc...",
  "....cCCCCCCc....",
  ".....cccccc.....",
  "................",
];

export const HONEY_PALETTE: SpritePalette = {
  c: [140, 84, 48, 255], // the clay pot
  C: [176, 112, 66, 255], // pot, lit
  h: [236, 168, 32, 255], // honey brimming at the lip
  H: [255, 222, 110, 255], // honey, glinting
  y: [224, 150, 36, 255], // honey seen through the pot's glaze
  Y: [255, 206, 92, 255], // a highlight
};

/** The farming kit's icons, by item type id. */
export const FARMING_SPRITES = {
  hoe: (): IPixelImage => rasterizeSprite(HOE_SPRITE, HOE_PALETTE),
  wheat_seeds: (): IPixelImage => rasterizeSprite(WHEAT_SEEDS_SPRITE, WHEAT_SEEDS_PALETTE),
  wheat: (): IPixelImage => rasterizeSprite(WHEAT_SPRITE, WHEAT_PALETTE),
  honey: (): IPixelImage => rasterizeSprite(HONEY_SPRITE, HONEY_PALETTE),
  // The front of a full hive: the entrance, and honey running down it
  bee_hive: (): IPixelImage => renderBeeHiveFace("front", BEE_HIVE_GROWTH_STAGES - 1),
} as const;
