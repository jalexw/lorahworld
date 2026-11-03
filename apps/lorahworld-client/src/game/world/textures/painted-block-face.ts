// painted-block-face.ts
//
// A painted block face: a surface recipe as the ground (wood, straw,
// woven cloth) with a palette sprite drawn over it — the furniture the
// noise layers cannot draw: a workbench's tools, an alchemy table's jars,
// a bookshelf's books, a hay bale's twine, a rug's pattern. The sprite is
// laid over the softened ground and brushed lightly itself, so a painted
// block sits as softly in the world as the plain ones. Pure, like the
// recipes; the registry of every painted block is painted-block-faces.ts.

import { renderSurfaceTexture, type IPixelImage, type ISurfaceTextureRecipe } from "./pixel-textures";
import { softenSurfacePixels } from "./pixel-textures/surface-softening";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

/** The faces a painted cube draws (the cube's face groups). */
export type PaintedBlockFace = "side" | "top" | "bottom";

/** One face: a ground recipe, and the furniture drawn over it (`.` lets the ground show). */
export interface IPaintedBlockFace {
  readonly recipe: ISurfaceTextureRecipe;
  readonly overlay?: readonly string[];
  readonly palette?: SpritePalette;
}

/** How softly a face's drawn furniture is brushed once it is laid over the ground. */
export const PAINTED_OVERLAY_SOFTNESS = 0.3 as const satisfies number;

/**
 * Lays an image over another of the same size: every opaque pixel of
 * `overlay` replaces the one beneath it. Returns a new image.
 */
export function compositePixelImage(base: IPixelImage, overlay: IPixelImage): IPixelImage {
  if (base.width !== overlay.width || base.height !== overlay.height) {
    throw new Error(
      `Cannot lay a ${overlay.width}×${overlay.height} image over a ${base.width}×${base.height} one`,
    );
  }
  const data = new Uint8ClampedArray(base.data);
  for (let i = 0; i < data.length; i += 4) {
    if (overlay.data[i + 3]! > 0) {
      data[i] = overlay.data[i]!;
      data[i + 1] = overlay.data[i + 1]!;
      data[i + 2] = overlay.data[i + 2]!;
      data[i + 3] = 255;
    }
  }
  return { width: base.width, height: base.height, data };
}

/** An opaque square image softened by `softness` (see surface-softening.ts). */
export function softenPixelImage(image: IPixelImage, softness: number): IPixelImage {
  const size: number = image.width;
  if (image.height !== size) {
    throw new Error(`Cannot soften a ${image.width}×${image.height} image: faces are square`);
  }
  const pixels = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    pixels[i * 3] = image.data[i * 4]!;
    pixels[i * 3 + 1] = image.data[i * 4 + 1]!;
    pixels[i * 3 + 2] = image.data[i * 4 + 2]!;
  }
  const soft: Float32Array = softenSurfacePixels(pixels, size, softness);
  const data = new Uint8ClampedArray(image.data);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = Math.round(soft[i * 3]!);
    data[i * 4 + 1] = Math.round(soft[i * 3 + 1]!);
    data[i * 4 + 2] = Math.round(soft[i * 3 + 2]!);
  }
  return { width: size, height: size, data };
}

/**
 * One painted face at `size` pixels (the overlay is drawn at that size
 * too): the ground alone when the face draws nothing over it.
 */
export function renderPaintedBlockFace(face: IPaintedBlockFace, size: number): IPixelImage {
  const ground: IPixelImage = renderSurfaceTexture(face.recipe, size);
  if (!face.overlay || !face.palette) {
    return ground;
  }
  const painted = compositePixelImage(ground, rasterizeSprite(face.overlay, face.palette));
  return softenPixelImage(painted, PAINTED_OVERLAY_SOFTNESS);
}
