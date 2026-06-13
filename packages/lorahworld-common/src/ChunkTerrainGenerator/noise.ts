// noise.ts
//
// Small deterministic value-noise implementation used by terrain generators.
// Uses only 32-bit integer math (no trig) so results are identical across
// JavaScript runtimes and platforms.

/** FNV-1a hash of a string into an unsigned 32-bit seed */
export function hashStringToSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Deterministic hash of integer lattice coordinates into [0, 1) */
export function hashLatticePoint(seed: number, x: number, y: number): number {
  let h = (seed >>> 0) ^ Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Smooth value noise in [0, 1): random values at lattice points every
 * `period` units, smoothly interpolated in between.
 */
export function valueNoise2d(
  seed: number,
  x: number,
  y: number,
  period: number,
): number {
  const gx = Math.floor(x / period);
  const gy = Math.floor(y / period);
  const tx = smoothstep((x - gx * period) / period);
  const ty = smoothstep((y - gy * period) / period);
  const v00 = hashLatticePoint(seed, gx, gy);
  const v10 = hashLatticePoint(seed, gx + 1, gy);
  const v01 = hashLatticePoint(seed, gx, gy + 1);
  const v11 = hashLatticePoint(seed, gx + 1, gy + 1);
  return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty);
}

export interface INoiseOctave {
  period: number;
  amplitude: number;
}

/** Weighted sum of value-noise octaves, normalized back into [0, 1) */
export function fractalValueNoise2d(
  seed: number,
  x: number,
  y: number,
  octaves: readonly INoiseOctave[],
): number {
  let total = 0;
  let totalAmplitude = 0;
  for (let i = 0; i < octaves.length; i++) {
    const octave = octaves[i]!;
    // Offset the seed per octave so octaves are decorrelated
    total +=
      valueNoise2d(seed + i * 0x9e3779b9, x, y, octave.period) *
      octave.amplitude;
    totalAmplitude += octave.amplitude;
  }
  if (totalAmplitude <= 0) {
    return 0;
  }
  return total / totalAmplitude;
}
