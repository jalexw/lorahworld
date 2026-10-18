// natural-height.ts
//
// The smooth ground of the biome_v2 world before anything has been built
// on it: a pure function of the seed and a world point, so every tile
// sampling it at its vertices agrees with its neighbours along their
// borders. The broad shape is biome_v1's elevation field read continuously
// rather than cut into height levels — sampled half a chunk off, so at
// every chunk's centre the ground stands at that chunk's own level and its
// biome (chosen per chunk from the same field) fits it — with rolling
// detail over the land, ridges over the mountains, and the sea bed falling
// away below the shore.

import { fractalValueNoise2d, valueNoise2d } from "../../noise";
import {
  ELEVATION_NOISE_OCTAVES,
  HEIGHT_LEVEL_BAND_COUNT,
  MAX_LAND_HEIGHT_LEVEL,
  MIN_RAW_HEIGHT_LEVEL,
  NOISE_CONTRAST,
} from "../constants";
import {
  GROUND_DETAIL_OCTAVES,
  GROUND_DETAIL_SEED_OFFSET,
  MOUNTAIN_RIDGE_FULL,
  MOUNTAIN_RIDGE_HEIGHT,
  MOUNTAIN_RIDGE_PERIOD,
  MOUNTAIN_RIDGE_SEED_OFFSET,
  MOUNTAIN_RIDGE_START,
  OCEAN_FLOOR_CURVE,
  OCEAN_FLOOR_SLOPE,
  SHORE_DETAIL_FRACTION,
} from "./constants";

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * The elevation field at world (x, z) as a continuous height level: below
 * 0 is the sea, and at a chunk's centre its floor is biome_v1's level for
 * that chunk (`biomeChunkHeightLevel`, the spawn plaza aside).
 */
export function continuousElevationLevel(
  seed: number,
  x: number,
  z: number,
  chunk_size: number,
): number {
  const noise = fractalValueNoise2d(
    seed,
    x / chunk_size - 0.5,
    z / chunk_size - 0.5,
    ELEVATION_NOISE_OCTAVES,
  );
  const shaped = Math.max((noise - 0.5) * NOISE_CONTRAST + 0.5, 0);
  return Math.min(
    shaped * HEIGHT_LEVEL_BAND_COUNT + MIN_RAW_HEIGHT_LEVEL,
    MAX_LAND_HEIGHT_LEVEL + 1,
  );
}

/** The broad shape: the level as a height on land, the sea bed falling away below the shore. */
export function broadGroundHeight(level: number): number {
  if (level >= 0) {
    return level;
  }
  const depth = -level;
  return -(depth * OCEAN_FLOOR_SLOPE + depth * depth * OCEAN_FLOOR_CURVE);
}

/** The most the rolling detail lifts (or sinks) the ground: its octaves' amplitudes summed. */
export const GROUND_DETAIL_TOTAL_AMPLITUDE: number = GROUND_DETAIL_OCTAVES.reduce(
  (total, octave) => total + octave.amplitude,
  0,
);

/** Rolling detail in [-total amplitude, +total amplitude], on axes turned off the lattice. */
export function groundDetail(seed: number, x: number, z: number): number {
  // A 3-4-5 turn: exact in floating point, so the same everywhere
  const u = x * 0.8 - z * 0.6;
  const v = x * 0.6 + z * 0.8;
  let detail = 0;
  GROUND_DETAIL_OCTAVES.forEach(({ period, amplitude }, i): void => {
    const noise = valueNoise2d(
      (seed + GROUND_DETAIL_SEED_OFFSET + i * 0x9e3779b9) >>> 0,
      u,
      v,
      period,
    );
    detail += (noise * 2 - 1) * amplitude;
  });
  return detail;
}

/** Ridged noise in [0, 1]: sharp crests where the noise crosses its middle. */
function ridge(seed: number, x: number, z: number): number {
  const u = x * 0.6 + z * 0.8;
  const v = -x * 0.8 + z * 0.6;
  const noise = valueNoise2d((seed + MOUNTAIN_RIDGE_SEED_OFFSET) >>> 0, u, v, MOUNTAIN_RIDGE_PERIOD);
  const crest = 1 - Math.abs(noise * 2 - 1);
  return crest * crest;
}

/** The untouched ground height at world (x, z). */
export function naturalGroundHeight(
  seed: number,
  x: number,
  z: number,
  chunk_size: number,
): number {
  const level = continuousElevationLevel(seed, x, z, chunk_size);
  const detail_weight =
    SHORE_DETAIL_FRACTION + (1 - SHORE_DETAIL_FRACTION) * smoothstep(0, 2, level);
  const ridges =
    smoothstep(MOUNTAIN_RIDGE_START, MOUNTAIN_RIDGE_FULL, level) *
    MOUNTAIN_RIDGE_HEIGHT *
    ridge(seed, x, z);
  return broadGroundHeight(level) + groundDetail(seed, x, z) * detail_weight + ridges;
}

export { smoothstep };
