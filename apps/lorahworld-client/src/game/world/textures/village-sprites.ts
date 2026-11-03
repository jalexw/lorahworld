// village-sprites.ts
//
// The hotbar icons of the village blocks (see @lorahworld/common/
// Inventory's village-item-types): the cubes — pine planks, thatch, clay
// bricks, plaster, the timber frame and the barrel — as their own side
// faces; the oak and thatch stairs cut in profile out of the oak planks'
// and the thatch's faces, like the stone stairs (masonry-sprites.ts); and
// the glass window, the oak table and the oak chair hand-drawn as 16×16
// palette sprites in their blocks' colours (village-block-appearance.ts).

import type { BlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { renderBlockFaceTexture, type BlockFace } from "./block-face-textures";
import { STAIRS_MASK, cutBlockFaceSilhouette } from "./masonry-sprites";

const GLASS_WINDOW_SPRITE: readonly string[] = [
  "................",
  ".FFFFFFFFFFFFFF.",
  ".FggggggfggggsF.",
  ".FgwwgggfgwwgsF.",
  ".FgwggggfgwgggF.",
  ".FggggggfggggsF.",
  ".FggggggfgggggF.",
  ".FffffffffffffF.",
  ".FggggggfggggsF.",
  ".FgwwgggfgwwgsF.",
  ".FgwggggfgwgggF.",
  ".FggggggfggggsF.",
  ".FggggggfgggggF.",
  ".SSSSSSSSSSSSSS.",
  ".dddddddddddddd.",
  "................",
];

export const GLASS_WINDOW_SPRITE_PALETTE: SpritePalette = {
  F: [168, 122, 78, 255], // the oak frame
  f: [146, 104, 66, 255], // the mullion and transom
  S: [196, 150, 98, 255], // the sill, catching the light
  d: [120, 84, 52, 255], // under the sill
  g: [196, 228, 242, 255], // the glass, the sky in it
  s: [170, 206, 226, 255], // the glass in shade
  w: [250, 254, 255, 255], // a glint
};

const OAK_TABLE_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "..TTTTTTTTTTTT..",
  ".TttttttttttttT.",
  ".EEEEEEEEEEEEEE.",
  "..LaaaaaaaaaaL..",
  "..Ll........Ll..",
  "..Ll........Ll..",
  "..Ll........Ll..",
  "..Ll........Ll..",
  "..Ll........Ll..",
  "..LL........LL..",
  "................",
];

export const OAK_TABLE_SPRITE_PALETTE: SpritePalette = {
  T: [214, 170, 118, 255], // the top's far edge, catching the light
  t: [196, 150, 98, 255], // the top
  E: [150, 108, 68, 255], // its front edge
  a: [134, 96, 60, 255], // the apron
  L: [162, 116, 72, 255], // the legs
  l: [128, 90, 56, 255], // the legs in shade
};

const OAK_CHAIR_SPRITE: readonly string[] = [
  "................",
  ".....Lw....wL...",
  ".....LwRRRRwL...",
  ".....LwrrrrwL...",
  ".....Lw....wL...",
  ".....LwRRRRwL...",
  ".....LwrrrrwL...",
  ".....Lw....wL...",
  "....sssssssssL..",
  "...SSSSSSSSSSL..",
  "...EEEEEEEEEEL..",
  "...Lw.....LwLw..",
  "...Lw.....Lw.w..",
  "...LwKKKKKLw.w..",
  "...Lw.....Lw.w..",
  "................",
];

export const OAK_CHAIR_SPRITE_PALETTE: SpritePalette = {
  L: [162, 116, 72, 255], // the oak legs and uprights
  w: [128, 90, 56, 255], // ...in shade
  R: [184, 136, 88, 255], // a rail of the ladder back, catching the light
  r: [140, 100, 62, 255], // ...its underside
  s: [242, 214, 138, 255], // the woven seat's far edge
  S: [224, 192, 112, 255], // the woven straw seat
  E: [176, 142, 74, 255], // the seat's front edge
  K: [140, 100, 62, 255], // the stretcher
};

/** A village block's icon cut from one of its faces. */
function faceIcon(block_type: BlockType, face: BlockFace = "side"): () => IPixelImage {
  return (): IPixelImage => {
    const image = renderBlockFaceTexture(block_type, face);
    if (!image) {
      throw new Error(`Block ${block_type} has no ${face} face to draw an icon from`);
    }
    return image;
  };
}

/** The village items' icons, by item type id. */
export const VILLAGE_SPRITES = {
  pine_planks: faceIcon("PINE_PLANKS"),
  oak_stairs: (): IPixelImage => cutBlockFaceSilhouette("OAK_PLANKS", STAIRS_MASK),
  thatch: faceIcon("THATCH"),
  thatch_stairs: (): IPixelImage => cutBlockFaceSilhouette("THATCH", STAIRS_MASK),
  clay_bricks: faceIcon("CLAY_BRICKS"),
  plaster: faceIcon("PLASTER"),
  timber_frame: faceIcon("TIMBER_FRAME"),
  glass_window: (): IPixelImage => rasterizeSprite(GLASS_WINDOW_SPRITE, GLASS_WINDOW_SPRITE_PALETTE),
  barrel: faceIcon("BARREL"),
  oak_table: (): IPixelImage => rasterizeSprite(OAK_TABLE_SPRITE, OAK_TABLE_SPRITE_PALETTE),
  oak_chair: (): IPixelImage => rasterizeSprite(OAK_CHAIR_SPRITE, OAK_CHAIR_SPRITE_PALETTE),
} as const;
