// masonry-sprites.ts
//
// The hotbar icons of the shaped masonry and the chest (their items live in
// the common package's masonry-item-types.ts beside the stone bricks and
// cobblestone, whose icons are plain block faces). The stairs and the
// battlement are drawn in profile cut out of the stone bricks' own face
// texture — a stair's high step and low tread, a battlement's base course
// and its two corner merlons — with their top edges catching the light and
// their right edges in shadow, so the icon is the block's own masonry. The
// chest is a hand-drawn palette sprite seen from the front: an oak lid a
// shade lighter than the body above a dark seam, iron straps and corner
// caps, and the brass latch.

import type { BlockType } from "@lorahworld/common/Blocks";
import { renderBlockFaceTexture } from "./block-face-textures";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

/** Profile of the stair: the high step on the left, the low tread on the right. */
export const STAIRS_MASK: readonly string[] = [
  ...Array.from({ length: 8 }, (): string => "########........"),
  ...Array.from({ length: 8 }, (): string => "################"),
];

/** Profile of the battlement: the base course and a five-pixel merlon at each end. */
export const BATTLEMENT_MASK: readonly string[] = [
  ...Array.from({ length: 8 }, (): string => "#####......#####"),
  ...Array.from({ length: 8 }, (): string => "################"),
];

/** How much a silhouette's top edge is brightened and its right edge darkened. */
const TOP_EDGE_LIGHT = 1.15;
const RIGHT_EDGE_SHADE = 0.8;

/**
 * Cuts a block's face texture to a silhouette (`#` kept, `.` transparent),
 * lighting the top edge of every surface and shading every right-hand
 * edge — a shaped block's icon in its own material.
 */
export function cutBlockFaceSilhouette(
  block_type: BlockType,
  mask: readonly string[],
): IPixelImage {
  const face: IPixelImage | null = renderBlockFaceTexture(block_type);
  if (!face) {
    throw new Error(`${block_type} has no face texture to cut an icon from`);
  }
  const { width, height } = face;
  const filled = (x: number, y: number): boolean =>
    x >= 0 && x < width && y >= 0 && y < height && mask[y]?.[x] === "#";
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!filled(x, y)) {
        continue;
      }
      const factor: number = !filled(x, y - 1)
        ? TOP_EDGE_LIGHT
        : !filled(x + 1, y)
          ? RIGHT_EDGE_SHADE
          : 1;
      const offset = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        data[offset + channel] = face.data[offset + channel]! * factor;
      }
      data[offset + 3] = 255;
    }
  }
  return { width, height, data };
}

const CHEST_SPRITE: readonly string[] = [
  "................",
  "................",
  ".kkkkkkkkkkkkkk.",
  ".ILLLILLLLILLLI.",
  ".illlillllillli.",
  ".illlillllillli.",
  ".illlilGglillli.",
  ".isssisggsisssi.",
  ".iBBBiBggBiBBBi.",
  ".iBBBiBddBiBBBi.",
  ".iBBBiBBBBiBBBi.",
  ".ibbbibbbbibbbi.",
  ".iBBBiBBBBiBBBi.",
  ".iBBBiBBBBiBBBi.",
  ".kkkkkkkkkkkkkk.",
  "................",
];

/** The chest's palette, matching its block's vertex colours. */
export const CHEST_PALETTE: SpritePalette = {
  k: [44, 30, 18, 255], // the dark rim of the lid and the foot
  L: [198, 142, 82, 255], // the lid's top edge, catching the light
  l: [170, 116, 62, 255], // the lid
  s: [50, 32, 16, 255], // the seam where the lid closes
  B: [134, 86, 44, 255], // the oak body
  b: [108, 70, 36, 255], // a seam between the body's planks
  i: [74, 74, 84, 255], // iron straps and corner caps
  I: [116, 116, 128, 255], // iron catching the light
  G: [246, 220, 132, 255], // the latch's highlight
  g: [212, 174, 76, 255], // the brass latch
  d: [150, 116, 44, 255], // the latch's shadowed foot
};

/** The masonry and chest icons drawn as sprites, by item type id. */
export const MASONRY_SPRITES = {
  stone_stairs: (): IPixelImage => cutBlockFaceSilhouette("STONE_BRICKS", STAIRS_MASK),
  stone_battlement: (): IPixelImage => cutBlockFaceSilhouette("STONE_BRICKS", BATTLEMENT_MASK),
  chest: (): IPixelImage => rasterizeSprite(CHEST_SPRITE, CHEST_PALETTE),
} as const;
