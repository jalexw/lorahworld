// star-field.ts
//
// The stars: a fixed, seeded scatter of points over the whole celestial
// sphere (see `celestial-sphere.ts` — the sphere turns, so stars below the
// horizon now rise later in the night). Each star gets a direction, a size in
// whole screen pixels (crisp squares, like the game's pixel art), a
// brightness and a faint tint. Pure and deterministic, so the sky is the same
// on every mount and in tests.

/** How many stars cover the whole sphere; about half are above the horizon at once. */
export const STAR_COUNT = 1800 as const satisfies number;

/** Star sizes in screen pixels (scaled by the device pixel ratio when drawn). */
export const STAR_SIZES_PX = [1, 2, 3] as const satisfies readonly number[];

/** The dimmest a star is drawn, as a fraction of full brightness. */
export const MIN_STAR_BRIGHTNESS = 0.3 as const satisfies number;

/** Star tints: most white, some blue-white, some warm. Channels in [0, 1]. */
export const STAR_TINTS = [
  [1, 1, 1],
  [0.8, 0.88, 1],
  [1, 0.9, 0.74],
] as const satisfies readonly (readonly [number, number, number])[];

export interface IStarField {
  count: number;
  /** Unit directions, xyz per star. */
  directions: Float32Array;
  /** Size in screen pixels, one per star. */
  sizes: Float32Array;
  /** Brightness in [MIN_STAR_BRIGHTNESS, 1], one per star. */
  brightness: Float32Array;
  /** Tint, rgb per star. */
  tints: Float32Array;
  /** A per-star phase offset in [0, 2π) so the stars do not twinkle in step. */
  twinkle_offsets: Float32Array;
}

/** A seeded xorshift32 stream of numbers in [0, 1). */
export function seededRandom(seed: number): () => number {
  let state: number = seed >>> 0 || 0x9e3779b9;
  return (): number => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x100000000;
  };
}

/**
 * A star's brightness from a uniform roll: a steep power so most stars are
 * dim and only a few are bright, as in a real night sky.
 */
export function starBrightnessFromRoll(roll: number): number {
  return MIN_STAR_BRIGHTNESS + (1 - MIN_STAR_BRIGHTNESS) * roll ** 3;
}

/** Brighter stars are drawn bigger: three pixels for the brightest few. */
export function starSizeForBrightness(brightness: number): number {
  if (brightness >= 0.95) {
    return STAR_SIZES_PX[2];
  }
  if (brightness >= 0.7) {
    return STAR_SIZES_PX[1];
  }
  return STAR_SIZES_PX[0];
}

export function generateStarField(
  count: number = STAR_COUNT,
  seed: number = 0x5eed57a2,
): IStarField {
  const random = seededRandom(seed);
  const directions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const brightness = new Float32Array(count);
  const tints = new Float32Array(count * 3);
  const twinkle_offsets = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // Uniform over the sphere: uniform height, uniform azimuth
    const y: number = random() * 2 - 1;
    const azimuth: number = random() * 2 * Math.PI;
    const ring: number = Math.sqrt(Math.max(0, 1 - y * y));
    directions[i * 3] = ring * Math.cos(azimuth);
    directions[i * 3 + 1] = y;
    directions[i * 3 + 2] = ring * Math.sin(azimuth);

    const b: number = starBrightnessFromRoll(random());
    brightness[i] = b;
    sizes[i] = starSizeForBrightness(b);

    const tintRoll: number = random();
    const tint = STAR_TINTS[tintRoll < 0.7 ? 0 : tintRoll < 0.85 ? 1 : 2];
    tints[i * 3] = tint[0];
    tints[i * 3 + 1] = tint[1];
    tints[i * 3 + 2] = tint[2];

    twinkle_offsets[i] = random() * 2 * Math.PI;
  }
  return { count, directions, sizes, brightness, tints, twinkle_offsets };
}
