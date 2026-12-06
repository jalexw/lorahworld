// lens-flare-sprites.ts
//
// The pieces of the sun's lens flare (see
// game/world/atmosphere/lens-flare/), as small pixel images in the sun
// sprite's own style — stepped, never smooth: a wide glow of rings, a
// starburst of rays, a flat disc with a brighter rim (the "ghosts" strung
// along the line through the middle of the view) and a thin ring. All
// white: the flare tints each element as it draws it, and the alpha is how
// much of it is added onto the view. They are laid side by side in one
// atlas, in `LENS_FLARE_SPRITES` order, each with a clear border so
// nearest-neighbour sampling never bleeds from one into the next.

import type { IPixelImage } from "./pixel-textures";

/** Width and height of each flare sprite, in pixels. */
export const LENS_FLARE_SPRITE_SIZE = 32 as const satisfies number;

export const LENS_FLARE_SPRITES = ["glow", "burst", "disc", "ring"] as const;

export type LensFlareSprite = (typeof LENS_FLARE_SPRITES)[number];

/**
 * The glow's rings from the middle out: pixels nearer the centre than
 * `within` (a fraction of the half-width) get `alpha`.
 */
export const LENS_FLARE_GLOW_RINGS: readonly { within: number; alpha: number }[] = [
  { within: 0.16, alpha: 190 },
  { within: 0.32, alpha: 120 },
  { within: 0.5, alpha: 70 },
  { within: 0.7, alpha: 36 },
  { within: 0.92, alpha: 14 },
];

/** How far the starburst's straight and diagonal rays reach (fractions of the half-width). */
const BURST_AXIS_REACH = 0.92 as const satisfies number;
const BURST_DIAGONAL_REACH = 0.6 as const satisfies number;
/** The alpha a ray starts at beside the core, falling off in `BURST_STEPS` steps along it. */
const BURST_RAY_ALPHA = 200 as const satisfies number;
const BURST_STEPS = 5 as const satisfies number;

type TAlphaAt = (dx: number, dy: number, distance: number) => number;

/** Step a 0..1 value down to one of `steps` levels (1 stays 1, 0 stays 0). */
function stepped(value: number, steps: number): number {
  return Math.ceil(Math.min(1, Math.max(0, value)) * steps) / steps;
}

function glowAlpha(_dx: number, _dy: number, distance: number): number {
  return LENS_FLARE_GLOW_RINGS.find((ring) => distance < ring.within)?.alpha ?? 0;
}

function burstAlpha(dx: number, dy: number, distance: number): number {
  if (distance < 0.14) {
    return 255;
  }
  // One pixel either side of the axes, and of the diagonals
  const on_axis: boolean = Math.min(Math.abs(dx), Math.abs(dy)) < 1;
  const on_diagonal: boolean = Math.abs(Math.abs(dx) - Math.abs(dy)) < 1;
  let reach: number = 0;
  if (on_axis) {
    reach = 1 - distance / BURST_AXIS_REACH;
  } else if (on_diagonal) {
    reach = 0.7 * (1 - distance / BURST_DIAGONAL_REACH);
  }
  // A faint halo of light between the rays, close in
  const halo: number = distance < 0.34 ? 60 : 0;
  return Math.max(halo, Math.round(BURST_RAY_ALPHA * stepped(reach, BURST_STEPS)));
}

function discAlpha(_dx: number, _dy: number, distance: number): number {
  if (distance >= 0.88) {
    return 0;
  }
  return distance >= 0.74 ? 255 : 130;
}

function ringAlpha(_dx: number, _dy: number, distance: number): number {
  if (distance >= 0.9) {
    return 0;
  }
  return distance >= 0.78 ? 255 : 26;
}

const ALPHA_AT: Record<LensFlareSprite, TAlphaAt> = {
  glow: glowAlpha,
  burst: burstAlpha,
  disc: discAlpha,
  ring: ringAlpha,
};

/** Fill `data` at (offset_x + x, y) of an image `stride` pixels wide with one sprite. */
function drawSprite(sprite: LensFlareSprite, data: Uint8ClampedArray, stride: number, offset_x: number): void {
  const size: number = LENS_FLARE_SPRITE_SIZE;
  const half: number = size / 2;
  const alphaAt: TAlphaAt = ALPHA_AT[sprite];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // From the image's centre to the pixel's centre
      const dx: number = x + 0.5 - half;
      const dy: number = y + 0.5 - half;
      const alpha: number = alphaAt(dx, dy, Math.hypot(dx, dy) / half);
      if (alpha > 0) {
        data.set([255, 255, 255, alpha], (y * stride + offset_x + x) * 4);
      }
    }
  }
}

/** One flare sprite on its own (for tests and previews). */
export function renderLensFlareSprite(sprite: LensFlareSprite): IPixelImage {
  const size: number = LENS_FLARE_SPRITE_SIZE;
  const data = new Uint8ClampedArray(size * size * 4);
  drawSprite(sprite, data, size, 0);
  return { width: size, height: size, data };
}

/** Every flare sprite side by side, in `LENS_FLARE_SPRITES` order. */
export function renderLensFlareAtlas(): IPixelImage {
  const size: number = LENS_FLARE_SPRITE_SIZE;
  const width: number = size * LENS_FLARE_SPRITES.length;
  const data = new Uint8ClampedArray(width * size * 4);
  LENS_FLARE_SPRITES.forEach((sprite, index) => drawSprite(sprite, data, width, index * size));
  return { width, height: size, data };
}
