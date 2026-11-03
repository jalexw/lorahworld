// surface-softening.ts
//
// The last pass over every surface texture: each pixel is drawn part of the
// way towards a gentle blur of its neighbourhood, so a lone fleck melts
// into its surroundings, a crack or a mortar line gets a soft edge and the
// noise's patches shade into each other — pixel art painted with a soft
// brush rather than stamped. The texels stay crisp squares on screen (the
// textures are still magnified nearest-neighbour); it is the colours
// between them that soften. The blur wraps at the texture edge, so a tile
// stays seamless.

/** How far a surface is softened when its recipe does not say (0 = crisp, 1 = fully blurred). */
export const DEFAULT_SURFACE_SOFTNESS = 0.5 as const satisfies number;

/** The blur: a 3×3 Gaussian (1 2 1 / 2 4 2 / 1 2 1, over 16), row by row. */
const SOFTENING_KERNEL: readonly number[] = [1, 2, 1, 2, 4, 2, 1, 2, 1].map(
  (weight): number => weight / 16,
);

/**
 * `pixels` (row-major RGB floats, `size`² pixels) softened by `softness`:
 * each pixel blended that far towards the Gaussian blur of the 3×3 pixels
 * round it, wrapping at the edge. Returns a new buffer; a softness of 0
 * returns a copy.
 */
export function softenSurfacePixels(
  pixels: Float32Array,
  size: number,
  softness: number,
): Float32Array {
  const amount: number = Math.max(0, Math.min(1, softness));
  const out = new Float32Array(pixels.length);
  if (amount === 0) {
    out.set(pixels);
    return out;
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const blurred: [number, number, number] = [0, 0, 0];
      let k = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const row: number = ((y + dy + size) % size) * size;
        for (let dx = -1; dx <= 1; dx++) {
          const weight: number = SOFTENING_KERNEL[k++]!;
          const offset: number = (row + ((x + dx + size) % size)) * 3;
          blurred[0] += pixels[offset]! * weight;
          blurred[1] += pixels[offset + 1]! * weight;
          blurred[2] += pixels[offset + 2]! * weight;
        }
      }
      const offset: number = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel++) {
        const here: number = pixels[offset + channel]!;
        out[offset + channel] = here + (blurred[channel]! - here) * amount;
      }
    }
  }
  return out;
}
