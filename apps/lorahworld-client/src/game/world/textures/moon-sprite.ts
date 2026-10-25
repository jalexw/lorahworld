// moon-sprite.ts
//
// The moon in the overworld sky, as two pixel images drawn one over the
// other by the night sky (see game/world/atmosphere/night-sky/MoonRenderer):
// a round 16×16 disc — pale highlands, grey-blue seas (the maria) sprawling
// over its upper left, a dark sea on the right edge and a bright rayed
// crater low in the south — and a larger 16×16 glow of stepped rings that is
// *added* onto the sky around it. The disc is drawn full; the renderer's
// shader shows only the part the sun lights for the moon's phase, and tints
// it warm near the horizon or red on a blood moon. Crisp like the sun.

import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

/** Width and height of the moon's disc image, in pixels. */
export const MOON_DISC_SPRITE_SIZE = 16 as const satisfies number;

export const MOON_DISC_SPRITE_ROWS: readonly string[] = [
  ".....eeeeee.....",
  "...eccmmcccce...",
  "..ecmmmmcmmcce..",
  ".ecmmdmmcmmmcce.",
  ".emmmmmccmdmmce.",
  "emmmmcccmmmmmcce",
  "emmmccccmmmcdmce",
  "emmcckocccmmcdde",
  "emmcccccccmccmce",
  "ecmmccccccccccce",
  "eccmcccccccckcce",
  ".ecccccccccccce.",
  ".ecccccckccccce.",
  "..ecccckokccce..",
  "...ecccckccce...",
  ".....eeeeee.....",
];

export const MOON_DISC_SPRITE_PALETTE: SpritePalette = {
  k: [246, 246, 238, 255], // bright crater rims and rays
  c: [226, 226, 216, 255], // the pale highlands
  e: [198, 200, 192, 255], // the limb, a shade darker
  o: [180, 180, 174, 255], // a crater's floor
  m: [170, 174, 180, 255], // the grey-blue seas
  d: [146, 150, 162, 255], // the darkest seas
};

export function renderMoonDiscSprite(): IPixelImage {
  return rasterizeSprite(MOON_DISC_SPRITE_ROWS, MOON_DISC_SPRITE_PALETTE);
}

/** Width and height of the glow image, in pixels. */
export const MOON_GLOW_SPRITE_SIZE = 16 as const satisfies number;

/** The glow's colour, a cool silver; its alpha is how much each ring adds. */
const MOON_GLOW_COLOR: readonly [number, number, number] = [196, 212, 255];

/**
 * The glow's rings from the middle out (as in the sun's glow: pixels whose
 * distance from the centre, as a fraction of the half-width, is below
 * `within` add `alpha` / 255 of the colour). Fainter than the sun's; the
 * innermost ring is wide enough to lie under the whole disc, so the
 * renderer can match the disc's unlit part to the glow behind it.
 */
export const MOON_GLOW_RINGS: readonly { within: number; alpha: number }[] = [
  { within: 0.46, alpha: 60 },
  { within: 0.62, alpha: 34 },
  { within: 0.8, alpha: 16 },
  { within: 0.97, alpha: 6 },
];

export function renderMoonGlowSprite(): IPixelImage {
  const size: number = MOON_GLOW_SPRITE_SIZE;
  const half: number = size / 2;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance: number = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
      const ring = MOON_GLOW_RINGS.find((candidate) => distance < candidate.within);
      if (!ring) {
        continue;
      }
      const pixel: RGBA = [...MOON_GLOW_COLOR, ring.alpha];
      data.set(pixel, (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}

/** The glow's innermost ring's share of its colour (what the dark disc sits on). */
export const MOON_GLOW_CENTER_ALPHA: number = (MOON_GLOW_RINGS[0]?.alpha ?? 0) / 255;

/** The glow's colour as 0..1 sRGB, for the renderer's tint maths. */
export const MOON_GLOW_COLOR_SRGB: readonly [number, number, number] = [
  MOON_GLOW_COLOR[0] / 255,
  MOON_GLOW_COLOR[1] / 255,
  MOON_GLOW_COLOR[2] / 255,
];
