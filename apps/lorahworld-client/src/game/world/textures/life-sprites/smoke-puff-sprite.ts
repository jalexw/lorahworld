// smoke-puff-sprite.ts
//
// One puff of campfire smoke as a 16×16 point sprite: a lumpy cloud of a
// few overlapping lobes, its alpha stepped from a denser middle out to a
// thin rim (pixel art, not a smooth blur), lighter on top than underneath
// as if lit from above. White-grey, so the smoke's own colour — paler by
// day, darker by night, warm over the flames — tints it.

import type { IPixelImage } from "../pixel-textures";

/** Width and height of the puff, in pixels. */
export const SMOKE_PUFF_SPRITE_SIZE = 16 as const satisfies number;

/** The lobes the puff is made of: centre (x, y) and radius, in pixels from the top left. */
export const SMOKE_PUFF_LOBES: readonly { x: number; y: number; r: number }[] = [
  { x: 8, y: 9.5, r: 5.6 },
  { x: 5, y: 7.5, r: 3.6 },
  { x: 11, y: 7, r: 3.8 },
  { x: 8, y: 5, r: 3.4 },
];

/**
 * Alpha by how deep inside the cloud a pixel lies (1 at a lobe's centre, 0
 * on its edge): denser toward the middle, a few steps out to nothing.
 */
export const SMOKE_PUFF_STEPS: readonly { above: number; alpha: number }[] = [
  { above: 0.55, alpha: 150 },
  { above: 0.3, alpha: 100 },
  { above: 0.06, alpha: 48 },
];

/** Grey of the puff's top and of its underside. */
const SMOKE_TOP_GREY = 255;
const SMOKE_BOTTOM_GREY = 196;

/** How deep inside the cloud a point lies: the best of the lobes, 0 outside them all. */
export function smokePuffDepth(px: number, py: number): number {
  let depth = 0;
  for (const lobe of SMOKE_PUFF_LOBES) {
    const inside: number = 1 - Math.hypot(px - lobe.x, py - lobe.y) / lobe.r;
    if (inside > depth) {
      depth = inside;
    }
  }
  return depth;
}

export function renderSmokePuffSprite(): IPixelImage {
  const size: number = SMOKE_PUFF_SPRITE_SIZE;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const grey: number = Math.round(
      SMOKE_TOP_GREY + (SMOKE_BOTTOM_GREY - SMOKE_TOP_GREY) * (y / (size - 1)),
    );
    for (let x = 0; x < size; x++) {
      const depth: number = smokePuffDepth(x + 0.5, y + 0.5);
      const step = SMOKE_PUFF_STEPS.find((candidate) => depth > candidate.above);
      if (!step) {
        continue;
      }
      data.set([grey, grey, grey, step.alpha], (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}
