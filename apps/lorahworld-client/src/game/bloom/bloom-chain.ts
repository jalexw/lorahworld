// bloom-chain.ts
//
// The sizes of the bloom's blur chain: the frame's bright parts are
// shrunk by half again and again (each level a wider blur for the same
// work), then blended back up from the smallest. Pure.

/** The most levels the chain has: 1/2, 1/4, … 1/32 of the frame. */
export const BLOOM_MAX_LEVELS = 5 as const satisfies number;
/** A level is not made narrower or shorter than this many pixels. */
export const BLOOM_MIN_LEVEL_SIZE = 8 as const satisfies number;
/**
 * Blending back up, how much of each level is the wider blur beneath it
 * (the rest its own): the levels' shares of the glow then sum to 1, so an
 * 8-bit chain never clips however bright the frame.
 */
export const BLOOM_UPSAMPLE_BLEND = 0.6 as const satisfies number;

export interface IBloomLevelSize {
  width: number;
  height: number;
}

/**
 * The chain's level sizes for a frame `width` × `height` pixels, largest
 * first: each half the one before (rounded down), stopping before a side
 * would drop under `BLOOM_MIN_LEVEL_SIZE` — but always at least one level.
 */
export function bloomLevelSizes(width: number, height: number): IBloomLevelSize[] {
  const sizes: IBloomLevelSize[] = [];
  let w: number = Math.max(1, Math.floor(Number.isFinite(width) ? width : 1));
  let h: number = Math.max(1, Math.floor(Number.isFinite(height) ? height : 1));
  for (let level = 0; level < BLOOM_MAX_LEVELS; level++) {
    w = Math.max(1, Math.floor(w / 2));
    h = Math.max(1, Math.floor(h / 2));
    if (level > 0 && (w < BLOOM_MIN_LEVEL_SIZE || h < BLOOM_MIN_LEVEL_SIZE)) {
      break;
    }
    sizes.push({ width: w, height: h });
  }
  return sizes;
}

/**
 * Each level's share of the finished glow, largest level first, when the
 * chain is blended up with `blend` (they sum to 1).
 */
export function bloomLevelShares(levels: number, blend: number = BLOOM_UPSAMPLE_BLEND): number[] {
  const shares: number[] = [];
  let beneath: number = 1;
  for (let level = 0; level < levels; level++) {
    const last: boolean = level === levels - 1;
    shares.push(last ? beneath : beneath * (1 - blend));
    beneath *= blend;
  }
  return shares;
}
