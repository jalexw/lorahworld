// light-sprites.ts
//
// The hotbar icons of the items that light the dark (see
// @lorahworld/common/Inventory's light-item-types), hand-drawn as 16×16
// palette sprites like the tools: the torch, held slanting up to the right
// — its wooden handle from the lower left, the dark pitch-soaked wrapping
// at its head and a flame burning on it, a pale core in orange tongues.
// The held model (`game/items/TorchModel.tsx`) is painted from this
// palette, so the torch in hand is the torch in the hotbar. And the
// lantern: a little iron lantern, ring handle and pyramid roof over a glass
// glowing gold, white-hot at its heart — the lantern block's own colours
// (`game/world/blocks/cottage-block-appearance.ts`).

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

const LANTERN_SPRITE: readonly string[] = [
  "................",
  "......oooo......",
  "......o..o......",
  "......RRRR......",
  ".....RRRRRR.....",
  "....RRRRRRRR....",
  "...IIIIIIIIII...",
  "...IGyyyyyyGI...",
  "...IGyywwyyGI...",
  "...IGywwwwyGI...",
  "...IGywwwwyGI...",
  "...IGyywwyyGI...",
  "...IGyyyyyyGI...",
  "...IIIIIIIIII...",
  "..IIIIIIIIIIII..",
  "................",
];

export const LANTERN_SPRITE_PALETTE: SpritePalette = {
  o: [74, 68, 80, 255], // the ring handle
  R: [92, 84, 102, 255], // the roof
  I: [74, 68, 80, 255], // the iron frame and foot
  G: [255, 190, 110, 255], // the glass's amber edge
  y: [255, 217, 138, 255], // the glow
  w: [255, 246, 214, 255], // the flame's white-hot heart
};

/** The light items' icons derived from sprites, by item type id. */
export const LIGHT_SPRITES = {
  torch: (): IPixelImage => rasterizeSprite(TORCH_SPRITE, TORCH_SPRITE_PALETTE),
  lantern: (): IPixelImage => rasterizeSprite(LANTERN_SPRITE, LANTERN_SPRITE_PALETTE),
} as const;
