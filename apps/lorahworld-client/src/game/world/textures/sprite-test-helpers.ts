// sprite-test-helpers.ts — shared checks for the sprite tests: an icon's
// size and fill, and whether a registry's icon path points at a file
// under the client's `public/`.

import { expect } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { IPixelImage } from "./pixel-textures";

const PUBLIC_DIR: string = join(import.meta.dir, "..", "..", "..", "..", "public");

/** Whether a public asset path (`/items/x.png`) names a file in `public/`. */
export function publicAssetExists(assetPath: string): boolean {
  return existsSync(join(PUBLIC_DIR, assetPath));
}

/** How many of the image's pixels are fully opaque. */
export function countOpaquePixels(image: IPixelImage): number {
  let opaque = 0;
  for (let i = 3; i < image.data.length; i += 4) {
    if (image.data[i] === 255) opaque++;
  }
  return opaque;
}

/** A 16×16 icon with at least `minOpaque` solid pixels. */
export function expectIcon(image: IPixelImage, minOpaque: number = 16): void {
  expect(image.width).toBe(16);
  expect(image.height).toBe(16);
  expect(countOpaquePixels(image)).toBeGreaterThanOrEqual(minOpaque);
}

/** The image's pixels as one string, to tell two icons apart. */
export function pixelKey(image: IPixelImage): string {
  return Array.from(image.data).join(",");
}
