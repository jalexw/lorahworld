// hills.ts
//
// The hills of the biome_v2 world: tall, broad swells and hollows laid over
// the land's broad shape, scaled region by region by a slow hilliness
// field — so the land runs from gentle lowland, barely rolling, to hill
// country rising and falling several blocks within a chunk — and faded out
// over the lowest land so the coasts stay gentle. Pure in the seed and a
// world point; on axes turned off the chunk lattice, so no hill lines up
// with a chunk.

import { fractalValueNoise2d, valueNoise2d } from "../../noise";
import {
  HILL_CONTRAST,
  HILL_OCTAVES,
  HILL_VALLEY_DEPTH,
  HILL_SEED_OFFSET,
  HILLINESS_GENTLE,
  HILLINESS_HILLY,
  HILLINESS_MIN,
  HILLINESS_OCTAVES,
  HILLINESS_SEED_OFFSET,
  HILLS_FULL_LEVEL,
  MOUNTAIN_HILL_SCALE,
  MOUNTAIN_RIDGE_FULL,
  MOUNTAIN_RIDGE_START,
} from "./constants";

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/** The turn each hill octave is laid on: (cos, sin) of 5-12-13, 8-15-17 and 20-21-29 triangles. */
const HILL_OCTAVE_TURNS: readonly (readonly [number, number])[] = [
  [12 / 13, 5 / 13],
  [8 / 17, 15 / 17],
  [21 / 29, -20 / 29],
];

/** How hilly the country at world (x, z) is: HILLINESS_MIN in the gentlest lowland, 1 in hill country. */
export function hilliness(seed: number, x: number, z: number): number {
  const noise = fractalValueNoise2d(
    (seed + HILLINESS_SEED_OFFSET) >>> 0,
    x,
    z,
    HILLINESS_OCTAVES,
  );
  return HILLINESS_MIN + (1 - HILLINESS_MIN) * smoothstep(HILLINESS_GENTLE, HILLINESS_HILLY, noise);
}

/**
 * The hills' full height either way at world (x, z), before hilliness and
 * the coast scale it. Each octave's noise is pushed towards its extremes
 * (HILL_CONTRAST), which rounds the crests, flattens the valley floors and
 * steepens the flanks between them — hills, rather than a gentle swell —
 * and the valleys only dip HILL_VALLEY_DEPTH as deep as the hills rise, so
 * the hills stand up out of the land rather than carving it into lakes.
 */
export function hillRelief(seed: number, x: number, z: number): number {
  let relief = 0;
  HILL_OCTAVES.forEach(({ period, amplitude }, i): void => {
    // Each octave on axes of its own (Pythagorean turns: exact in floating
    // point), so their lattices never line up into boxy plateaus
    const [cos, sin] = HILL_OCTAVE_TURNS[i % HILL_OCTAVE_TURNS.length]!;
    const u = x * cos - z * sin;
    const v = x * sin + z * cos;
    const noise = valueNoise2d((seed + HILL_SEED_OFFSET + i * 0x9e3779b9) >>> 0, u, v, period);
    const shaped = smoothstep(0.5 - HILL_CONTRAST, 0.5 + HILL_CONTRAST, noise) * 2 - 1;
    relief += valleyShallowed(shaped) * amplitude;
  });
  return relief;
}

/**
 * Maps [-1, 1] onto [-HILL_VALLEY_DEPTH, 1] along a smooth, rising curve
 * (a quadratic, so the ground has no crease where crest turns to valley).
 */
export function valleyShallowed(shaped: number): number {
  const k = HILL_VALLEY_DEPTH;
  return ((1 + k) / 2) * shaped + ((1 - k) / 2) * shaped * shaped;
}

/**
 * The hills at world (x, z) over land of elevation `level` (see
 * `continuousElevationLevel`): none over the sea, growing in from the
 * shore to full height at HILLS_FULL_LEVEL, scaled by the hilliness — and
 * up in the mountains, by up to MOUNTAIN_HILL_SCALE more, hilly or not.
 */
export function hillHeight(seed: number, x: number, z: number, level: number): number {
  const inland = smoothstep(0, HILLS_FULL_LEVEL, level);
  if (inland <= 0) {
    return 0;
  }
  const mountains = smoothstep(MOUNTAIN_RIDGE_START, MOUNTAIN_RIDGE_FULL, level);
  const scale = Math.max(hilliness(seed, x, z), mountains) * (1 + (MOUNTAIN_HILL_SCALE - 1) * mountains);
  return hillRelief(seed, x, z) * scale * inland;
}
