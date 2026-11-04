// glow-sprites.ts
//
// The point sprites of the ambient life that shines: a firefly's glow, a
// campfire's ember and a mote of cave dust — and the round drop of a
// fountain's spray, stepped the same way. All white, so each point's own
// colour tints them, with their alpha stepped in rings rather than smooth
// to match the pixel art (like the sun's glow); the effects draw them added
// onto the scene (see `world/life/`).

import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite, type SpritePalette } from "../sprite-raster";

/** One ring of a stepped glow: pixels nearer the middle than `within` (a share of the half-width) get `alpha`. */
export interface IGlowRing {
  readonly within: number;
  readonly alpha: number;
}

/** A square white glow of stepped rings, brightest in the middle, clear in the corners. */
export function renderSteppedGlowSprite(size: number, rings: readonly IGlowRing[]): IPixelImage {
  const half: number = size / 2;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance: number = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
      const ring: IGlowRing | undefined = rings.find((candidate) => distance < candidate.within);
      if (!ring) {
        continue;
      }
      data.set([255, 255, 255, ring.alpha], (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}

/** Width and height of the firefly's glow, in pixels. */
export const FIREFLY_GLOW_SPRITE_SIZE = 8 as const satisfies number;

/** A hot little core in a soft halo: most of the sprite is the halo. */
export const FIREFLY_GLOW_RINGS: readonly IGlowRing[] = [
  { within: 0.3, alpha: 255 },
  { within: 0.55, alpha: 150 },
  { within: 0.8, alpha: 72 },
  { within: 1.05, alpha: 28 },
];

export function renderFireflyGlowSprite(): IPixelImage {
  return renderSteppedGlowSprite(FIREFLY_GLOW_SPRITE_SIZE, FIREFLY_GLOW_RINGS);
}

/** A spark: a solid 2×2 heart with a fainter rim. */
export const EMBER_SPRITE_ROWS: readonly string[] = [
  ".hh.",
  "hwwh",
  "hwwh",
  ".hh.",
];

const EMBER_SPRITE_PALETTE: SpritePalette = {
  w: [255, 255, 255, 255],
  h: [255, 255, 255, 130],
};

export function renderEmberSprite(): IPixelImage {
  return rasterizeSprite(EMBER_SPRITE_ROWS, EMBER_SPRITE_PALETTE);
}

/** A drop of water: round, a solid middle in a soft rim (the fountain's spray). */
export const WATER_DROP_SPRITE_SIZE = 8 as const satisfies number;
export const WATER_DROP_RINGS: readonly IGlowRing[] = [
  { within: 0.45, alpha: 255 },
  { within: 0.75, alpha: 190 },
  { within: 1.0, alpha: 70 },
];

export function renderWaterDropSprite(): IPixelImage {
  return renderSteppedGlowSprite(WATER_DROP_SPRITE_SIZE, WATER_DROP_RINGS);
}

/** A mote of dust: a faint speck, softer than the ember. */
export const DUST_MOTE_SPRITE_ROWS: readonly string[] = [
  ".dd.",
  "dDDd",
  "dDDd",
  ".dd.",
];

const DUST_MOTE_SPRITE_PALETTE: SpritePalette = {
  D: [255, 255, 255, 190],
  d: [255, 255, 255, 64],
};

export function renderDustMoteSprite(): IPixelImage {
  return rasterizeSprite(DUST_MOTE_SPRITE_ROWS, DUST_MOTE_SPRITE_PALETTE);
}
