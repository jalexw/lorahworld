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

/**
 * Lays `overlay`'s rows over `base`'s, its top-left corner at column `left`
 * of row `top`: every character of the overlay that is not `.` replaces the
 * base's there. For sprites drawn from one shared recipe — a wand's shaft
 * under each wand's own tip, a book under each grimoire's emblem.
 */
export function overlaySpriteRows(
  base: readonly string[],
  overlay: readonly string[],
  top: number = 0,
  left: number = 0,
): string[] {
  const rows: string[] = [...base];
  overlay.forEach((line, i): void => {
    const y: number = top + i;
    const row: string | undefined = rows[y];
    if (row === undefined) {
      throw new Error(`Overlay row ${i} falls below the sprite`);
    }
    if (left < 0 || left + line.length > row.length) {
      throw new Error(`Overlay row ${i} runs past the sprite's ${row.length} columns`);
    }
    rows[y] = Array.from(row, (key, x): string => {
      const over: string | undefined = line[x - left];
      return over === undefined || over === "." ? key : over;
    }).join("");
  });
  return rows;
}

/** The rows with each `[x, y]` point repainted as palette key `key`. */
export function markSpriteRows(
  rows: readonly string[],
  points: readonly (readonly [number, number])[],
  key: string,
): string[] {
  const out: string[] = [...rows];
  for (const [x, y] of points) {
    const row: string | undefined = out[y];
    if (row === undefined || x < 0 || x >= row.length) {
      throw new Error(`Point (${x}, ${y}) is outside the sprite`);
    }
    out[y] = row.slice(0, x) + key + row.slice(x + 1);
  }
  return out;
}
