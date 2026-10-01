// sun-sprite.ts
//
// The sun in the overworld sky, as two pixel images drawn one over the other
// by the atmosphere (see game/world/atmosphere/SunRenderer.tsx): a round
// 10×10 disc, white-hot in the middle and golden at the edge, and a larger
// 16×16 glow of stepped rings that is *added* onto the sky around it, so the
// sky brightens toward the sun rather than being painted over. The renderer
// tints both orange as the sun nears the horizon and fades them with the
// weather.

import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

export const SUN_DISC_SPRITE_ROWS: readonly string[] = [
  "..rrrrrr..",
  ".rccccccr.",
  "rccwwwwccr",
  "rcwwwwwwcr",
  "rcwwwwwwcr",
  "rcwwwwwwcr",
  "rcwwwwwwcr",
  "rccwwwwccr",
  ".rccccccr.",
  "..rrrrrr..",
];

export const SUN_DISC_SPRITE_PALETTE: SpritePalette = {
  w: [255, 255, 240, 255], // the white-hot middle
  c: [255, 243, 188, 255], // the disc
  r: [255, 220, 118, 255], // the golden edge
};

export function renderSunDiscSprite(): IPixelImage {
  return rasterizeSprite(SUN_DISC_SPRITE_ROWS, SUN_DISC_SPRITE_PALETTE);
}

/** Width and height of the glow image, in pixels. */
export const SUN_GLOW_SPRITE_SIZE = 16 as const satisfies number;

/** The glow's colour; its alpha is how much of it each ring adds to the sky. */
const SUN_GLOW_COLOR: readonly [number, number, number] = [255, 228, 168];

/**
 * The glow's rings from the middle out: each covers pixels whose distance
 * from the centre (as a fraction of the image's half-width) is below
 * `within`, and adds `alpha` / 255 of the glow colour. Stepped rather than
 * smooth, to match the pixel art.
 */
export const SUN_GLOW_RINGS: readonly { within: number; alpha: number }[] = [
  { within: 0.3, alpha: 90 },
  { within: 0.5, alpha: 55 },
  { within: 0.72, alpha: 28 },
  { within: 0.95, alpha: 12 },
];

export function renderSunGlowSprite(): IPixelImage {
  const size: number = SUN_GLOW_SPRITE_SIZE;
  const half: number = size / 2;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Distance from the image centre to the pixel centre
      const distance: number = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
      const ring = SUN_GLOW_RINGS.find((candidate) => distance < candidate.within);
      if (!ring) {
        continue;
      }
      const pixel: RGBA = [...SUN_GLOW_COLOR, ring.alpha];
      data.set(pixel, (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}
