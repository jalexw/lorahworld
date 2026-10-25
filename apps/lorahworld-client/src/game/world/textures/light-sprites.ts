// light-sprites.ts
//
// The hotbar icons of the items that light the dark (see
// @lorahworld/common/Inventory's light-item-types), hand-drawn as 16×16
// palette sprites like the tools: the torch, held slanting up to the right
// — its wooden handle from the lower left, the dark pitch-soaked wrapping
// at its head and a flame burning on it, a pale core in orange tongues.
// The held model (`game/items/TorchModel.tsx`) is painted from this
// palette, so the torch in hand is the torch in the hotbar.

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const TORCH_SPRITE: readonly string[] = [
  "...........r....",
  "..........rf.r..",
  "........r.fff...",
  ".........ffcff..",
  "........ffcccf..",
  "........fcyycf..",
  ".........ccycf..",
  "........kwwcc...",
  ".......kwbwk....",
  "......kwwwk.....",
  "......hdkk......",
  ".....hd.........",
  "....hd..........",
  "...hd...........",
  "..hd............",
  "..d.............",
];

export const TORCH_SPRITE_PALETTE: SpritePalette = {
  h: [138, 90, 43, 255], // the handle
  d: [107, 68, 32, 255], // the handle, shaded
  w: [74, 52, 36, 255], // the pitch-soaked wrapping
  b: [46, 32, 22, 255], // its binding band
  k: [36, 24, 16, 255], // the wrapping's charred edge
  r: [214, 74, 26, 255], // sparks and the flame's dark tips
  f: [255, 138, 42, 255], // the flame
  c: [255, 196, 92, 255], // the flame, brighter in
  y: [255, 233, 166, 255], // its pale core
};

/** The light items' icons derived from sprites, by item type id. */
export const LIGHT_SPRITES = {
  torch: (): IPixelImage => rasterizeSprite(TORCH_SPRITE, TORCH_SPRITE_PALETTE),
} as const;
