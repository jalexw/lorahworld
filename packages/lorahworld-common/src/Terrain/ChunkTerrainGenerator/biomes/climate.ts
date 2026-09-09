// climate.ts
//
// From the noise fields (noise-fields.ts) to a chunk's biome, as a pure
// function of (seed, chunk coordinates, noise tuning):
//
//   - the height level picks the ocean, shore and mountain biomes, which
//     turn to ice, gravel and snow in a cold climate,
//   - moisture splits land into dry / moderate / wet,
//   - temperature — cooled by altitude — into cold / temperate / hot, and
//   - spookiness into serene / ordinary / spooky: serene temperate land
//     that is not dry blossoms into cherry groves and spooky temperate land
//     withers into dead forest; ordinary land follows the climate table.

import { TERRAIN_DIRECTIONS } from "@/Terrain/Terrain";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { neighbourChunkCoords } from "../chunk-border-helpers";
import type { BiomeId } from "./biome-registry";
import {
  BEACH_MAX_HEIGHT_LEVEL,
  CHERRY_GROVE_MAX_SPOOKINESS,
  COLD_MAX_TEMPERATURE,
  DEAD_FOREST_MIN_SPOOKINESS,
  DESERT_MAX_MOISTURE,
  FOREST_MIN_MOISTURE,
  HOT_MIN_TEMPERATURE,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  OCEAN_HEIGHT_LEVEL,
} from "./constants";
import {
  biomeChunkHeightLevel,
  chunkMoisture,
  chunkSpookiness,
  chunkTemperature,
} from "./noise-fields";
import type { IBiomeNoiseTuning } from "./noise-tuning";

export const CLIMATE_BANDS = ["cold", "temperate", "hot"] as const;
export type ClimateBand = (typeof CLIMATE_BANDS)[number];

export const MOISTURE_BANDS = ["dry", "moderate", "wet"] as const;
export type MoistureBand = (typeof MOISTURE_BANDS)[number];

export const SPOOKINESS_BANDS = ["serene", "ordinary", "spooky"] as const;
export type SpookinessBand = (typeof SPOOKINESS_BANDS)[number];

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

export function spookinessBandForSpookiness(spookiness: number): SpookinessBand {
  if (spookiness < CHERRY_GROVE_MAX_SPOOKINESS) {
    return "serene";
  }
  if (spookiness >= DEAD_FOREST_MIN_SPOOKINESS) {
    return "spooky";
  }
  return "ordinary";
}

/** The spookiness band a chunk falls in (deterministic in the seed). */
export function chunkSpookinessBand(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): SpookinessBand {
  return spookinessBandForSpookiness(
    chunkSpookiness(seed, chunk_x, chunk_y, tuning),
  );
}

/** The climate band a chunk falls in (deterministic in the seed). */
export function chunkClimateBand(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): ClimateBand {
  return climateBandForTemperature(
    chunkTemperature(seed, chunk_x, chunk_y, tuning),
  );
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
 * The biome of a chunk. Pure in (seed, chunk coordinates, tuning): both
 * sides of any chunk border agree on each other's biome without generating
 * each other.
 */
export function chunkBiome(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  tuning: IBiomeNoiseTuning,
): BiomeId {
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y, tuning);
  const cold = chunkClimateBand(seed, chunk_x, chunk_y, tuning) === "cold";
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
      return (
        biomeChunkHeightLevel(seed, nx, ny, tuning) === OCEAN_HEIGHT_LEVEL
      );
    });
    if (touches_ocean) {
      return cold ? "stony_shore" : "beach";
    }
  }
  const climate = chunkClimateBand(seed, chunk_x, chunk_y, tuning);
  const moisture = moistureBandForMoisture(
    chunkMoisture(seed, chunk_x, chunk_y, tuning),
  );
  if (climate === "temperate") {
    const spookiness = chunkSpookinessBand(seed, chunk_x, chunk_y, tuning);
    if (spookiness === "spooky") {
      return "dead_forest";
    }
    if (spookiness === "serene" && moisture !== "dry") {
      return "cherry_grove";
    }
  }
  return CLIMATE_LAND_BIOMES[climate][moisture];
}
