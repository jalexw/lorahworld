// cottage-sprites.ts
//
// The hotbar icons of the cottage blocks (see @lorahworld/common/Inventory's
// cottage-item-types): the cubes — cherry and birch planks, the hay bale,
// the bookshelf — as their own side faces, the woven rug as its top (its
// heart), and the flower pot hand-drawn as a 16×16 palette sprite in the
// pot block's colours (`game/world/blocks/cottage-block-appearance.ts`): a
// terracotta pot with a rolled rim, two leaves and a pink bloom.

import type { BlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { renderBlockFaceTexture, type BlockFace } from "./block-face-textures";

const FLOWER_POT_SPRITE: readonly string[] = [
  "................",
  "................",
  ".......pp.......",
  "......pPPp......",
  ".....pPeePp.....",
  "......pPPp......",
  ".......pp.......",
  "........s.......",
  "....ll..s..ll...",
  ".....llLsLll....",
  "...RRRRRRRRRR...",
  "...rrrrrrrrrr...",
  "....hccccccC....",
  "....hccccccC....",
  ".....hccccC.....",
  ".....CCCCCC.....",
];

export const FLOWER_POT_SPRITE_PALETTE: SpritePalette = {
  p: [245, 155, 192, 255], // the petals
  P: [220, 110, 150, 255], // the petals in shade
  e: [255, 214, 92, 255], // the bloom's sunny eye
  s: [95, 168, 74, 255], // the stem
  l: [110, 182, 84, 255], // the leaves
  L: [78, 140, 62, 255], // the leaves in shade
  R: [233, 154, 114, 255], // the rolled rim
  r: [204, 120, 86, 255], // under the rim
  h: [232, 148, 108, 255], // the pot, catching the light
  c: [217, 130, 92, 255], // the terracotta
  C: [176, 98, 68, 255], // the pot in shade
};

/** A cottage block's icon cut from one of its faces. */
function faceIcon(block_type: BlockType, face: BlockFace = "side"): () => IPixelImage {
  return (): IPixelImage => {
    const image = renderBlockFaceTexture(block_type, face);
    if (!image) {
      throw new Error(`Block ${block_type} has no ${face} face to draw an icon from`);
    }
    return image;
  };
}

/** The cottage items' icons, by item type id (the lantern's is a light's, light-sprites.ts). */
export const COTTAGE_SPRITES = {
  cherry_planks: faceIcon("CHERRY_PLANKS"),
  birch_planks: faceIcon("BIRCH_PLANKS"),
  hay_bale: faceIcon("HAY_BALE"),
  bookshelf: faceIcon("BOOKSHELF"),
  woven_rug: faceIcon("WOVEN_RUG", "top"),
  flower_pot: (): IPixelImage => rasterizeSprite(FLOWER_POT_SPRITE, FLOWER_POT_SPRITE_PALETTE),
} as const;
