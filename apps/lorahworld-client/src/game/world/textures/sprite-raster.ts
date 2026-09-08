// sprite-raster.ts
//
// Hand-drawn pixel sprites are authored as rows of palette keys (one
// character per pixel, `.` for transparent) and rasterized into RGBA images
// here. Shared by the plant sprites in pixel-textures.ts, the flowers in
// flower-sprites.ts and the item icons rendered from them.

import type { IPixelImage, RGBA } from "./pixel-textures";

/** A 16-colour-style palette key → RGBA lookup for hand-drawn sprites. */
export type SpritePalette = Readonly<Record<string, RGBA>>;

/**
 * Rasterizes rows of palette keys into an RGBA image. `.` is transparent;
 * every other character must be in the palette. Rows are top-first, like
 * the image.
 */
export function rasterizeSprite(
  rows: readonly string[],
  palette: SpritePalette,
): IPixelImage {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const data = new Uint8ClampedArray(width * height * 4);
  rows.forEach((row, y): void => {
    if (row.length !== width) {
      throw new Error(`Sprite row ${y} has width ${row.length}, expected ${width}`);
    }
    for (let x = 0; x < width; x++) {
      const key = row[x]!;
      if (key === ".") {
        continue;
      }
      const color = palette[key];
      if (!color) {
        throw new Error(`Sprite uses unknown palette key '${key}'`);
      }
      const offset = (y * width + x) * 4;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];
      data[offset + 3] = color[3];
    }
  });
  return { width, height, data };
}

/** The same colour dimmed by `factor` (0..1), alpha untouched — for shading. */
export function shadeRGBA(color: RGBA, factor: number): RGBA {
  return [
    Math.round(color[0] * factor),
    Math.round(color[1] * factor),
    Math.round(color[2] * factor),
    color[3],
  ];
}
