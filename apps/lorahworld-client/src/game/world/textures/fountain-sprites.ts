// fountain-sprites.ts
//
// The hotbar icon of the water fountain (see @lorahworld/common/
// Inventory's fountain-item-types): a 16×16 palette sprite in the block's
// colours (fountain-block-appearance.ts) — the round basin seen a little
// from above, its pool behind the rim, the pedestal rising from it to the
// bowl, the water spilling over the bowl's lip, and the jet over the spout
// throwing droplets either side.

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const FOUNTAIN_SPRITE: readonly string[] = [
  "................",
  ".......jj.......",
  ".....j.JJ.j.....",
  "....d..JJ..d....",
  "...d...JJ...d...",
  "...d...ss...d...",
  "...LLLLLLLLLL...",
  "...wSSSSSSSSw...",
  "...w.SSSSSS.w...",
  "...w...pp...w...",
  ".llflllpplllfll.",
  ".LWfWWWppWWWfWL.",
  "LLLLLLLLLLLLLLLL",
  ".SSSSSSSSSSSSSS.",
  ".SaSSSSSSSSSSaS.",
  "..mmmmmmmmmmmm..",
];

export const FOUNTAIN_SPRITE_PALETTE: SpritePalette = {
  j: [238, 250, 255, 255], // the jet's crown, catching the sun
  J: [170, 226, 242, 255], // the jet
  d: [196, 236, 250, 255], // droplets thrown from it
  s: [200, 193, 178, 255], // the spout
  L: [226, 220, 207, 255], // the stone's lit lips: the bowl's and the basin's
  S: [201, 193, 178, 255], // the stone
  a: [163, 154, 139, 255], // ...in shade
  l: [186, 178, 163, 255], // the basin's far rim
  p: [190, 182, 167, 255], // the pedestal
  w: [150, 214, 234, 255], // the water spilling over the bowl
  f: [238, 250, 255, 255], // foam where it lands
  W: [120, 196, 222, 255], // the pool
  m: [126, 154, 90, 255], // moss round the foot
};

/** The fountain item's icon, by item type id. */
export const FOUNTAIN_SPRITES = {
  fountain: (): IPixelImage => rasterizeSprite(FOUNTAIN_SPRITE, FOUNTAIN_SPRITE_PALETTE),
} as const;
