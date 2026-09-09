// noise-fields.ts
//
// The seeded noise fields every chunk of the biome generators is read from.
// Each is a pure function of (seed, chunk coordinates, noise tuning), so
// both sides of any chunk border agree on each other's values without
// generating each other; the tuning (noise-tuning.ts) carries the octaves
// of every field, which is all that separates biome_v1 from biome_v2:
//
//   - elevation quantizes into height levels (ocean below 0, mountains
//     from MOUNTAINS_MIN_HEIGHT_LEVEL up),
//   - moisture in [0, 1),
//   - temperature in [0, 1) at sea level, cooled by altitude, and
//   - spookiness in [0, 1) — how haunted a region feels: serene land
//     blossoms, spooky land withers.
//
// climate.ts cuts these into bands and picks the biome.

import { fractalValueNoise2d } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import {
  HEIGHT_LEVEL_BAND_COUNT,
  MAX_LAND_HEIGHT_LEVEL,
  MIN_RAW_HEIGHT_LEVEL,
  MOISTURE_SEED_OFFSET,
  NOISE_CONTRAST,
  OCEAN_HEIGHT_LEVEL,
  SPOOKINESS_SEED_OFFSET,
  TEMPERATURE_LAPSE_PER_LEVEL,
  TEMPERATURE_SEED_OFFSET,
} from "./constants";
import type { IBiomeNoiseTuning } from "./noise-tuning";

/** Quantized terrain height level for a chunk (deterministic in the seed) */
export function biomeChunkHeightLevel(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): number {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return 0;
  }
  const noise = fractalValueNoise2d(
    seed,
    chunk_x,
    chunk_y,
    tuning.elevation,
  );
  // Stretch the contrast so oceans and peaks appear, then cut the result
  // into fixed-width bands. Only the floor is clamped: the stretched noise
  // may run past 1, and those chunks climb on above the eleventh band into
  // the mountains rather than flattening into one plateau.
  const shaped = Math.max((noise - 0.5) * NOISE_CONTRAST + 0.5, 0);
  const level =
    Math.floor(shaped * HEIGHT_LEVEL_BAND_COUNT) + MIN_RAW_HEIGHT_LEVEL;
  if (level < 0) {
    return OCEAN_HEIGHT_LEVEL;
  }
  return Math.min(level, MAX_LAND_HEIGHT_LEVEL);
}

/** Moisture in [0, 1) for a chunk (deterministic in the seed) */
export function chunkMoisture(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): number {
  return fractalValueNoise2d(
    (seed + MOISTURE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
    tuning.moisture,
  );
}

/**
 * The raw temperature noise in [0, 1) for a chunk — what the climate would
 * be at sea level. See {@link chunkTemperature} for the altitude-adjusted
 * value the biome is chosen from.
 */
export function chunkSeaLevelTemperature(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): number {
  return fractalValueNoise2d(
    (seed + TEMPERATURE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
    tuning.temperature,
  );
}

/**
 * Temperature of a chunk: the sea-level noise cooled by
 * TEMPERATURE_LAPSE_PER_LEVEL for every height level above sea level, so
 * mountain tops are colder than the lowlands beneath them. Can dip below 0
 * on the highest peaks of a cold region.
 */
export function chunkTemperature(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): number {
  const level = Math.max(
    0,
    biomeChunkHeightLevel(seed, chunk_x, chunk_y, tuning),
  );
  return (
    chunkSeaLevelTemperature(seed, chunk_x, chunk_y, tuning) -
    level * TEMPERATURE_LAPSE_PER_LEVEL
  );
}

/** Spookiness in [0, 1) for a chunk (deterministic in the seed). */
export function chunkSpookiness(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): number {
  return fractalValueNoise2d(
    (seed + SPOOKINESS_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
    tuning.spookiness,
  );
}
