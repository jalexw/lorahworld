// climate.ts
//
// The seeded noise fields that decide a chunk's biome, and the biome
// itself. Everything here is a pure function of (seed, chunk coordinates),
// so both sides of any chunk border agree on each other's biome without
// generating each other:
//
//   - elevation quantizes into height levels (ocean below 0, mountains
//     from MOUNTAINS_MIN_HEIGHT_LEVEL up),
//   - moisture splits land into dry / moderate / wet, and
//   - temperature — cooled by altitude — splits the world into cold /
//     temperate / hot climates.
//
// The climate table at the bottom turns (climate, moisture) into a land
// biome; the ocean, shore and mountain biomes come from the height level
// and turn to ice, gravel and snow in the cold, and the high temperate
// plateaus just below the mountains bloom into cherry groves.

import { TERRAIN_DIRECTIONS } from "@/Terrain";
import { fractalValueNoise2d } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { neighbourChunkCoords } from "../chunk-border-helpers";
import type { BiomeId } from "./biome-registry";
import {
  BEACH_MAX_HEIGHT_LEVEL,
  CHERRY_GROVE_MIN_HEIGHT_LEVEL,
  COLD_MAX_TEMPERATURE,
  DESERT_MAX_MOISTURE,
  ELEVATION_NOISE_OCTAVES,
  FOREST_MIN_MOISTURE,
  HEIGHT_LEVEL_BAND_COUNT,
  HOT_MIN_TEMPERATURE,
  MAX_LAND_HEIGHT_LEVEL,
  MIN_RAW_HEIGHT_LEVEL,
  MOISTURE_NOISE_OCTAVES,
  MOISTURE_SEED_OFFSET,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  NOISE_CONTRAST,
  OCEAN_HEIGHT_LEVEL,
  TEMPERATURE_LAPSE_PER_LEVEL,
  TEMPERATURE_NOISE_OCTAVES,
  TEMPERATURE_SEED_OFFSET,
} from "./constants";

/** Quantized terrain height level for a chunk (deterministic in the seed) */
export function biomeChunkHeightLevel(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): number {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return 0;
  }
  const noise = fractalValueNoise2d(
    seed,
    chunk_x,
    chunk_y,
    ELEVATION_NOISE_OCTAVES,
  );
  const shaped = Math.min(
    Math.max((noise - 0.5) * NOISE_CONTRAST + 0.5, 0),
    0.999999,
  );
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
): number {
  return fractalValueNoise2d(
    (seed + MOISTURE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
    MOISTURE_NOISE_OCTAVES,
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
): number {
  return fractalValueNoise2d(
    (seed + TEMPERATURE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
    TEMPERATURE_NOISE_OCTAVES,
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
): number {
  const level = Math.max(0, biomeChunkHeightLevel(seed, chunk_x, chunk_y));
  return (
    chunkSeaLevelTemperature(seed, chunk_x, chunk_y) -
    level * TEMPERATURE_LAPSE_PER_LEVEL
  );
}

export const CLIMATE_BANDS = ["cold", "temperate", "hot"] as const;
export type ClimateBand = (typeof CLIMATE_BANDS)[number];

export const MOISTURE_BANDS = ["dry", "moderate", "wet"] as const;
export type MoistureBand = (typeof MOISTURE_BANDS)[number];

export function climateBandForTemperature(temperature: number): ClimateBand {
  if (temperature < COLD_MAX_TEMPERATURE) {
    return "cold";
  }
  if (temperature >= HOT_MIN_TEMPERATURE) {
    return "hot";
  }
  return "temperate";
}

export function moistureBandForMoisture(moisture: number): MoistureBand {
  if (moisture < DESERT_MAX_MOISTURE) {
    return "dry";
  }
  if (moisture >= FOREST_MIN_MOISTURE) {
    return "wet";
  }
  return "moderate";
}

/** The climate band a chunk falls in (deterministic in the seed). */
export function chunkClimateBand(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): ClimateBand {
  return climateBandForTemperature(chunkTemperature(seed, chunk_x, chunk_y));
}

/**
 * The land biome of every (climate, moisture) combination — the heart of
 * the generator, as a table. The temperate row is the world as it was
 * before climates existed; the cold and hot rows are the new biomes.
 */
export const CLIMATE_LAND_BIOMES: Readonly<
  Record<ClimateBand, Readonly<Record<MoistureBand, BiomeId>>>
> = {
  cold: { dry: "tundra", moderate: "tundra", wet: "taiga" },
  temperate: { dry: "desert", moderate: "plains", wet: "forest" },
  hot: { dry: "desert", moderate: "savanna", wet: "jungle" },
};

/**
 * The biome of a chunk. Pure in (seed, chunk coordinates): both sides of any
 * chunk border agree on each other's biome without generating each other.
 */
export function chunkBiome(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): BiomeId {
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
  const cold = chunkClimateBand(seed, chunk_x, chunk_y) === "cold";
  if (level === OCEAN_HEIGHT_LEVEL) {
    return cold ? "frozen_ocean" : "ocean";
  }
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return "plains";
  }
  if (level >= MOUNTAINS_MIN_HEIGHT_LEVEL) {
    return cold ? "snowy_mountains" : "mountains";
  }
  if (level <= BEACH_MAX_HEIGHT_LEVEL) {
    const touches_ocean = TERRAIN_DIRECTIONS.some((side): boolean => {
      const [nx, ny] = neighbourChunkCoords(chunk_x, chunk_y, side);
      return biomeChunkHeightLevel(seed, nx, ny) === OCEAN_HEIGHT_LEVEL;
    });
    if (touches_ocean) {
      return cold ? "stony_shore" : "beach";
    }
  }
  const climate = chunkClimateBand(seed, chunk_x, chunk_y);
  const moisture = moistureBandForMoisture(
    chunkMoisture(seed, chunk_x, chunk_y),
  );
  if (
    climate === "temperate" &&
    moisture !== "dry" &&
    level >= CHERRY_GROVE_MIN_HEIGHT_LEVEL
  ) {
    return "cherry_grove";
  }
  return CLIMATE_LAND_BIOMES[climate][moisture];
}
