// climate.ts
//
// From the noise fields (noise-fields.ts) to a chunk's biome, as a pure
// function of (seed, chunk coordinates):
//
//   - the height level picks the ocean, shore and mountain biomes, which
//     turn to ice, gravel and snow in a cold climate,
//   - moisture splits land into dry / moderate / wet,
//   - temperature — cooled by altitude — into cold / temperate / hot, and
//   - spookiness into serene / ordinary / spooky: serene temperate land
//     that is not dry blossoms into cherry groves and spooky temperate land
//     withers into dead forest; ordinary land follows the climate table,
//   - except on the mild fringe of the cold climate, where land that is not
//     dry has turned to autumn forest rather than freezing over.

import { TERRAIN_DIRECTIONS } from "@/Terrain";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { neighbourChunkCoords } from "../chunk-border-helpers";
import type { BiomeId } from "./biome-registry";
import {
  AUTUMN_FOREST_MIN_TEMPERATURE,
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

/**
 * Whether a cold temperature is on the climate's mild fringe — at or above
 * AUTUMN_FOREST_MIN_TEMPERATURE — where land that is not dry turns to
 * autumn forest instead of taiga or tundra.
 */
export function isAutumnalTemperature(temperature: number): boolean {
  return (
    temperature >= AUTUMN_FOREST_MIN_TEMPERATURE &&
    climateBandForTemperature(temperature) === "cold"
  );
}

/** The spookiness band a chunk falls in (deterministic in the seed). */
export function chunkSpookinessBand(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): SpookinessBand {
  return spookinessBandForSpookiness(chunkSpookiness(seed, chunk_x, chunk_y));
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
  return chunkLandBiome(seed, chunk_x, chunk_y);
}

/**
 * The biome a chunk's climate makes of it as inland lowland — what
 * `chunkBiome` falls back on once the sea, the shores and the mountains are
 * ruled out: the climate table, cherry groves and dead forests by
 * spookiness, autumn forest on the cold climate's mild fringe.
 */
export function chunkLandBiome(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): BiomeId {
  const temperature = chunkTemperature(seed, chunk_x, chunk_y);
  const climate = climateBandForTemperature(temperature);
  const moisture = moistureBandForMoisture(
    chunkMoisture(seed, chunk_x, chunk_y),
  );
  if (climate === "temperate") {
    const spookiness = chunkSpookinessBand(seed, chunk_x, chunk_y);
    if (spookiness === "spooky") {
      return "dead_forest";
    }
    if (spookiness === "serene" && moisture !== "dry") {
      return "cherry_grove";
    }
  }
  if (moisture !== "dry" && isAutumnalTemperature(temperature)) {
    return "autumn_forest";
  }
  return CLIMATE_LAND_BIOMES[climate][moisture];
}
