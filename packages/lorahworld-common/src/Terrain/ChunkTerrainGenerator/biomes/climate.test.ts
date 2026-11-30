import { describe, it, expect } from "bun:test";
import { fractalValueNoise2d, hashStringToSeed } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import {
  AUTUMN_FOREST_MIN_TEMPERATURE,
  BIOME_DEFINITIONS,
  BIOME_IDS,
  CLIMATE_BANDS,
  CHERRY_GROVE_MAX_SPOOKINESS,
  CLIMATE_LAND_BIOMES,
  COLD_MAX_TEMPERATURE,
  ELEVATION_NOISE_OCTAVES,
  DEAD_FOREST_MIN_SPOOKINESS,
  HOT_MIN_TEMPERATURE,
  MOISTURE_BANDS,
  MAX_LAND_HEIGHT_LEVEL,
  OCEAN_HEIGHT_LEVEL,
  TEMPERATURE_LAPSE_PER_LEVEL,
  biomeChunkHeightLevel,
  chunkClimateBand,
  chunkMoisture,
  chunkSeaLevelTemperature,
  chunkSpookiness,
  chunkTemperature,
  climateBandForTemperature,
  isAutumnalTemperature,
  moistureBandForMoisture,
  spookinessBandForSpookiness,
} from "./index";

const SEED = hashStringToSeed("example");

describe("biome climate", () => {
  it("bands temperature into cold / temperate / hot at the thresholds", () => {
    expect(climateBandForTemperature(0)).toBe("cold");
    expect(climateBandForTemperature(COLD_MAX_TEMPERATURE - 1e-9)).toBe("cold");
    expect(climateBandForTemperature(COLD_MAX_TEMPERATURE)).toBe("temperate");
    expect(climateBandForTemperature(HOT_MIN_TEMPERATURE - 1e-9)).toBe(
      "temperate",
    );
    expect(climateBandForTemperature(HOT_MIN_TEMPERATURE)).toBe("hot");
    expect(climateBandForTemperature(0.99)).toBe("hot");
    expect(moistureBandForMoisture(0.1)).toBe("dry");
    expect(moistureBandForMoisture(0.5)).toBe("moderate");
    expect(moistureBandForMoisture(0.9)).toBe("wet");
  });

  it("finds the autumnal fringe at the warm edge of the cold climate", () => {
    expect(AUTUMN_FOREST_MIN_TEMPERATURE).toBeLessThan(COLD_MAX_TEMPERATURE);
    expect(isAutumnalTemperature(AUTUMN_FOREST_MIN_TEMPERATURE - 1e-9)).toBe(false);
    expect(isAutumnalTemperature(AUTUMN_FOREST_MIN_TEMPERATURE)).toBe(true);
    expect(isAutumnalTemperature(COLD_MAX_TEMPERATURE - 1e-9)).toBe(true);
    // Temperate land is past autumn's reach: it keeps its summer biomes
    expect(isAutumnalTemperature(COLD_MAX_TEMPERATURE)).toBe(false);
    expect(isAutumnalTemperature(0)).toBe(false);
  });

  it("bands spookiness into serene / ordinary / spooky at the thresholds", () => {
    expect(spookinessBandForSpookiness(0)).toBe("serene");
    expect(spookinessBandForSpookiness(CHERRY_GROVE_MAX_SPOOKINESS - 1e-9)).toBe("serene");
    expect(spookinessBandForSpookiness(CHERRY_GROVE_MAX_SPOOKINESS)).toBe("ordinary");
    expect(spookinessBandForSpookiness(DEAD_FOREST_MIN_SPOOKINESS - 1e-9)).toBe("ordinary");
    expect(spookinessBandForSpookiness(DEAD_FOREST_MIN_SPOOKINESS)).toBe("spooky");
    expect(spookinessBandForSpookiness(0.99)).toBe("spooky");
  });

  it("maps every climate and moisture band to a registered land biome", () => {
    for (const climate of CLIMATE_BANDS) {
      for (const moisture of MOISTURE_BANDS) {
        const biome = CLIMATE_LAND_BIOMES[climate][moisture];
        expect(BIOME_IDS).toContain(biome);
        expect(BIOME_DEFINITIONS[biome].is_water).toBe(false);
      }
    }
    // The temperate row is the world as it was before climates existed
    expect(CLIMATE_LAND_BIOMES.temperate).toEqual({
      dry: "desert",
      moderate: "plains",
      wet: "forest",
    });
  });

  it("keeps the noise fields in [0, 1) and independent of each other", () => {
    const pairs = new Set<string>();
    const spooky_pairs = new Set<string>();
    // Climate regions span tens of chunks: sample wide enough to meet
    // every combination
    for (let x = -150; x <= 150; x++) {
      for (let y = -150; y <= 150; y++) {
        const moisture = chunkMoisture(SEED, x, y);
        const temperature = chunkSeaLevelTemperature(SEED, x, y);
        const spookiness = chunkSpookiness(SEED, x, y);
        expect(moisture).toBeGreaterThanOrEqual(0);
        expect(moisture).toBeLessThan(1);
        expect(temperature).toBeGreaterThanOrEqual(0);
        expect(temperature).toBeLessThan(1);
        expect(spookiness).toBeGreaterThanOrEqual(0);
        expect(spookiness).toBeLessThan(1);
        pairs.add(
          `${moistureBandForMoisture(moisture)}/${climateBandForTemperature(temperature)}`,
        );
        spooky_pairs.add(
          `${spookinessBandForSpookiness(spookiness)}/${climateBandForTemperature(temperature)}`,
        );
      }
    }
    // Every (moisture, climate) and (spookiness, climate) combination
    // occurs: the fields are not just one noise field read twice.
    expect(pairs.size).toBe(CLIMATE_BANDS.length * MOISTURE_BANDS.length);
    expect(spooky_pairs.size).toBe(CLIMATE_BANDS.length * 3);
  });

  it("cools the temperature by the lapse rate for every level above sea level", () => {
    for (let x = -20; x <= 20; x++) {
      for (let y = -20; y <= 20; y++) {
        const level = Math.max(0, biomeChunkHeightLevel(SEED, x, y));
        expect(chunkTemperature(SEED, x, y)).toBeCloseTo(
          chunkSeaLevelTemperature(SEED, x, y) -
            level * TEMPERATURE_LAPSE_PER_LEVEL,
          9,
        );
        expect(chunkClimateBand(SEED, x, y)).toBe(
          climateBandForTemperature(chunkTemperature(SEED, x, y)),
        );
      }
    }
  });

  it("keeps every level below the old ceiling of 8 on the eleven-band mapping, and lets peaks climb past it", () => {
    // The generator's original mapping: eleven bands over -2..8 with the
    // stretched noise clamped, so everything above the eleventh band was
    // one flat plateau at level 8.
    const OLD_MAX = 8;
    const oldLevel = (x: number, y: number): number => {
      const noise = fractalValueNoise2d(SEED, x, y, ELEVATION_NOISE_OCTAVES);
      const shaped = Math.min(Math.max((noise - 0.5) * 2.4 + 0.5, 0), 0.999999);
      const level = Math.floor(shaped * 11) - 2;
      return level < 0 ? OCEAN_HEIGHT_LEVEL : Math.min(level, OLD_MAX);
    };
    let above_old_ceiling = 0;
    let highest = 0;
    for (let x = -80; x <= 80; x++) {
      for (let y = -80; y <= 80; y++) {
        if (isSpawnPlazaChunk(x, y)) continue; // spawn plaza
        const level = biomeChunkHeightLevel(SEED, x, y);
        const old = oldLevel(x, y);
        expect(level).toBeLessThanOrEqual(MAX_LAND_HEIGHT_LEVEL);
        if (old < OLD_MAX) {
          expect(level).toBe(old);
        } else {
          expect(level).toBeGreaterThanOrEqual(OLD_MAX);
          if (level > OLD_MAX) above_old_ceiling++;
          highest = Math.max(highest, level);
        }
      }
    }
    // The old plateaus now climb on: most of them above 8, some well above
    expect(above_old_ceiling).toBeGreaterThan(0);
    expect(highest).toBeGreaterThanOrEqual(12);
  });

  it("is deterministic in the seed", () => {
    expect(chunkTemperature(SEED, 12, -7)).toBe(chunkTemperature(SEED, 12, -7));
    expect(chunkTemperature(SEED + 1, 12, -7)).not.toBe(
      chunkTemperature(SEED, 12, -7),
    );
  });
});
