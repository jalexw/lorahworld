// cottage-decor-sprites.ts
//
// The hotbar icons of the cottagecore decorations (see
// @lorahworld/common/Inventory's cottage-decor-item-types): the pantry
// shelf and the crockery dresser as their own side faces, the patchwork
// quilt and the picnic blanket as their tops, and the candles, the picnic
// basket, the tea table, the rose trellis and the white picket fence
// hand-drawn as 16×16 palette sprites in their blocks' colours
// (game/world/blocks/cottage-decor/, picket-fence-appearance.ts).

import type { BlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { renderBlockFaceTexture, type BlockFace } from "./block-face-textures";
import { ROSE_TRELLIS_SPRITE_PALETTE, roseTrellisSprite } from "./rose-trellis-sprite";

export { roseTrellisSprite } from "./rose-trellis-sprite";

const CANDLES_SPRITE: readonly string[] = [
  "................",
  "....f...........",
  "...fFf..........",
  "....k...........",
  "...wwW....f.....",
  "...wwW...fFf....",
  "...dwW....k.....",
  "...wwW...wwW....",
  "...wwW.f.wwW....",
  "...wwWfFfwwd....",
  "...wwW.k.wwW....",
  "...wwWwwWwwW....",
  "...wwWwwWwwW....",
  "..bbbbbbbbbbbb..",
  "...BBBBBBBBBB...",
  "................",
];

export const CANDLES_SPRITE_PALETTE: SpritePalette = {
  f: [255, 196, 96, 255], // a flame
  F: [255, 246, 200, 255], // ...its bright heart
  k: [58, 46, 38, 255], // a wick
  w: [251, 241, 214, 255], // beeswax
  W: [226, 210, 172, 255], // ...in shade
  d: [241, 226, 184, 255], // a drip
  b: [214, 178, 100, 255], // the brass dish
  B: [168, 132, 66, 255], // ...its foot in shade
};

const PICNIC_BASKET_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....hhhhhh.....",
  "....h......h....",
  "...h........h...",
  "..LLLLLLLLLLLL..",
  "..dddddddddddd..",
  "..rWrWrWwkwkwk..",
  "..wkwkwkwkwkwk..",
  "..kwkwkwkwkwkw..",
  "..wkwkwkwkwkwk..",
  "..kwkwkwkwkwkw..",
  "..wkwkwkwkwkwk..",
  "...KKKKKKKKKK...",
  "................",
];

export const PICNIC_BASKET_SPRITE_PALETTE: SpritePalette = {
  h: [180, 138, 76, 255], // the willow handle
  L: [212, 170, 106, 255], // the lid, catching the light
  d: [168, 128, 72, 255], // under the lid
  r: [217, 88, 94, 255], // the gingham peeking out: red...
  W: [251, 244, 234, 255], // ...and white
  w: [217, 180, 116, 255], // the weave: light straw...
  k: [180, 138, 76, 255], // ...and dark
  K: [140, 104, 58, 255], // the foot in shade
};

const TEA_TABLE_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "....p...........",
  "...ccc..........",
  "..ccccc.........",
  ".hcrcccs..ccch..",
  ".hCCCCC...CCC...",
  ".TTTTTTTTTTTTTT.",
  ".LlLlLlLlLlLlLl.",
  "..L.L.L.L.L.L...",
  ".......WW.......",
  ".......WW.......",
  ".......WW.......",
  ".....DDDDDD.....",
  "................",
];

export const TEA_TABLE_SPRITE_PALETTE: SpritePalette = {
  p: [229, 143, 166, 255], // the lid's knob
  c: [248, 245, 239, 255], // white china
  C: [214, 206, 194, 255], // ...in shade
  r: [229, 143, 166, 255], // a rose sprig on the pot
  s: [236, 230, 220, 255], // the spout
  h: [226, 218, 204, 255], // a handle
  T: [251, 246, 236, 255], // the cloth
  L: [237, 227, 209, 255], // the lace...
  l: [252, 248, 240, 255], // ...and its holes
  W: [162, 116, 72, 255], // the pedestal
  D: [128, 90, 56, 255], // its foot
};

const WHITE_PICKET_FENCE_SPRITE: readonly string[] = [
  "................",
  "................",
  "..w....w....w...",
  ".www..www..www..",
  ".wwS..wwS..wwS..",
  ".wwS..wwS..wwS..",
  ".wwSRRwwSRRwwSR.",
  ".wwS..wwS..wwS..",
  ".wwS..wwS..wwS..",
  ".wwS..wwS..wwS..",
  ".wwSRRwwSRRwwSR.",
  ".wwS..wwS..wwS..",
  ".wwS..wwS..wwS..",
  ".wwS..wwS..wwS..",
  ".gGgGgGgGgGgGgG.",
  "................",
];

export const WHITE_PICKET_FENCE_SPRITE_PALETTE: SpritePalette = {
  w: [246, 243, 236, 255], // white paint
  S: [214, 208, 196, 255], // ...in shade
  R: [226, 220, 208, 255], // a rail behind the pickets
  g: [120, 176, 86, 255], // grass at its foot
  G: [96, 150, 70, 255],
};

/** A painted decoration's icon cut from one of its faces. */
function faceIcon(block_type: BlockType, face: BlockFace = "side"): () => IPixelImage {
  return (): IPixelImage => {
    const image = renderBlockFaceTexture(block_type, face);
    if (!image) {
      throw new Error(`Block ${block_type} has no ${face} face to draw an icon from`);
    }
    return image;
  };
}

/** The cottagecore decorations' icons, by item type id. */
export const COTTAGE_DECOR_SPRITES = {
  pantry_shelf: faceIcon("PANTRY_SHELF"),
  crockery_dresser: faceIcon("CROCKERY_DRESSER"),
  patchwork_quilt: faceIcon("PATCHWORK_QUILT", "top"),
  picnic_blanket: faceIcon("PICNIC_BLANKET", "top"),
  candles: (): IPixelImage => rasterizeSprite(CANDLES_SPRITE, CANDLES_SPRITE_PALETTE),
  picnic_basket: (): IPixelImage => rasterizeSprite(PICNIC_BASKET_SPRITE, PICNIC_BASKET_SPRITE_PALETTE),
  tea_table: (): IPixelImage => rasterizeSprite(TEA_TABLE_SPRITE, TEA_TABLE_SPRITE_PALETTE),
  rose_trellis: (): IPixelImage => rasterizeSprite(roseTrellisSprite(), ROSE_TRELLIS_SPRITE_PALETTE),
  white_picket_fence: (): IPixelImage => rasterizeSprite(WHITE_PICKET_FENCE_SPRITE, WHITE_PICKET_FENCE_SPRITE_PALETTE),
} as const;
