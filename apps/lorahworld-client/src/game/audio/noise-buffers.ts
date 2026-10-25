// noise-buffers.ts
//
// The looping noise the continuous sounds are filtered from: white (flat),
// pink (equal energy per octave — rain, wind) and brown (a deep rumble —
// surf, thunder, caves). Each loop is made seamless by crossfading its tail
// into its head, so a buffer playing round and round never clicks at the
// seam, and normalized below full scale. Pure: the randomness is injected,
// so tests get the same buffer every run.

export type NoiseColor = "white" | "pink" | "brown";

/** How long each colour's loop runs, in seconds (long enough not to be heard repeating). */
export const NOISE_LOOP_SECONDS: Readonly<Record<NoiseColor, number>> = {
  white: 1,
  pink: 5,
  brown: 5,
};

/** Seconds the tail of a loop is crossfaded into its head. */
export const NOISE_LOOP_CROSSFADE_SECONDS = 0.05 as const satisfies number;

/** The loudest sample a normalized pink or brown loop reaches. */
export const NOISE_PEAK = 0.9 as const satisfies number;

function generatePink(raw: Float32Array, random: () => number): void {
  // Paul Kellet's refined pink filter over white noise
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < raw.length; i++) {
    const white: number = random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    raw[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
  }
}

function generateBrown(raw: Float32Array, random: () => number): void {
  // Leaky integrated white noise: a random walk pulled back toward zero
  let last = 0;
  for (let i = 0; i < raw.length; i++) {
    last = (last + 0.02 * (random() * 2 - 1)) / 1.02;
    raw[i] = last;
  }
}

function removeDcAndNormalize(samples: Float32Array, peak: number): void {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i]!;
  }
  const mean: number = samples.length > 0 ? sum / samples.length : 0;
  let max = 0;
  for (let i = 0; i < samples.length; i++) {
    const value: number = samples[i]! - mean;
    samples[i] = value;
    max = Math.max(max, Math.abs(value));
  }
  if (max > 0) {
    const scale: number = peak / max;
    for (let i = 0; i < samples.length; i++) {
      samples[i] = samples[i]! * scale;
    }
  }
}

/**
 * Fills `samples` with a seamless loop of noise of a colour. `fade` is how
 * many samples of the loop's tail are crossfaded (equal power) into its
 * head: the loop is generated that much longer, so its last sample runs
 * straight on into its first.
 */
export function fillNoiseLoop(
  color: NoiseColor,
  samples: Float32Array,
  fade: number,
  random: () => number = Math.random,
): void {
  const length: number = samples.length;
  const crossfade: number = Math.max(0, Math.min(Math.floor(fade), Math.floor(length / 2)));
  const raw = new Float32Array(length + crossfade);
  if (color === "pink") {
    generatePink(raw, random);
  } else if (color === "brown") {
    generateBrown(raw, random);
  } else {
    for (let i = 0; i < raw.length; i++) {
      raw[i] = random() * 2 - 1;
    }
  }
  for (let i = 0; i < length; i++) {
    samples[i] = raw[i]!;
  }
  // The head fades from the raw tail (which follows on from the loop's
  // last sample) into the raw head: equal power for the colours (normalized
  // after), linear for white so it never leaves [-1, 1] (it is not
  // normalized: the one-shot effects are tuned against its full scale)
  for (let i = 0; i < crossfade; i++) {
    const t: number = i / crossfade;
    const fade_in: number = color === "white" ? t : Math.sin(t * (Math.PI / 2));
    const fade_out: number = color === "white" ? 1 - t : Math.cos(t * (Math.PI / 2));
    samples[i] = raw[i]! * fade_in + raw[length + i]! * fade_out;
  }
  if (color !== "white") {
    removeDcAndNormalize(samples, NOISE_PEAK);
  }
}
