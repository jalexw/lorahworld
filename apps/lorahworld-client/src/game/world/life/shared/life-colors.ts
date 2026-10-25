// life-colors.ts
//
// Colours for the ambient life, authored as sRGB hex like the rest of the
// game's palettes and turned once into the linear rgb triples the shaders
// and instance colours take, so the frame loop only reads numbers.

import { Color } from "three";

export type TLinearRgb = readonly [r: number, g: number, b: number];

const scratch = new Color();

/** An sRGB hex colour ("#ffcc66") as linear rgb. */
export function linearRgb(hex: string): TLinearRgb {
  scratch.set(hex);
  return [scratch.r, scratch.g, scratch.b];
}

/** A list of sRGB hex colours as linear rgb. */
export function linearPalette(hexes: readonly string[]): readonly TLinearRgb[] {
  return hexes.map(linearRgb);
}

/** One of a palette's colours, picked by a fraction in [0, 1). */
export function pickColor(palette: readonly TLinearRgb[], fraction: number): TLinearRgb {
  const index: number = Math.min(palette.length - 1, Math.max(0, Math.floor(fraction * palette.length)));
  return palette[index]!;
}
