// vibrato-curve.ts
//
// A player's vibrato as one automation curve on an oscillator's `detune`:
// a sine in cents that swells in over its first moments, sampled finely
// enough that the linear steps between samples are inaudible. Each
// instrument's curve is made once, as long as the longest held note, and a
// note takes the start of it (a view, not a copy). Pure.

/** Curve samples per second. */
export const VIBRATO_CURVE_RATE = 64 as const satisfies number;

/** The longest vibrato a note gets, in seconds (a longer note holds still after it). */
export const VIBRATO_CURVE_SECONDS = 12 as const satisfies number;

/** How long the vibrato takes to swell to its full depth. */
export const VIBRATO_SWELL_SECONDS = 0.35 as const satisfies number;

export function buildVibratoCurve(cents: number, hz: number): Float32Array {
  const count: number = VIBRATO_CURVE_RATE * VIBRATO_CURVE_SECONDS + 1;
  const curve = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t: number = i / VIBRATO_CURVE_RATE;
    const depth: number = cents * Math.min(1, t / VIBRATO_SWELL_SECONDS);
    curve[i] = depth * Math.sin(2 * Math.PI * hz * t);
  }
  return curve;
}

const curves = new Map<string, Float32Array>();

/** The shared curve for a vibrato of `cents` at `hz`. */
export function vibratoCurve(cents: number, hz: number): Float32Array {
  const key = `${cents}@${hz}`;
  let curve = curves.get(key);
  if (!curve) {
    curve = buildVibratoCurve(cents, hz);
    curves.set(key, curve);
  }
  return curve;
}

/** The start of a curve covering `seconds` (at least two samples), and how long it lasts; null when too short to matter. */
export function vibratoSpan(curve: Float32Array, seconds: number): { values: Float32Array; seconds: number } | null {
  const samples: number = Math.min(curve.length, Math.ceil(seconds * VIBRATO_CURVE_RATE) + 1);
  if (samples < 2) {
    return null;
  }
  return { values: curve.subarray(0, samples), seconds: (samples - 1) / VIBRATO_CURVE_RATE };
}
