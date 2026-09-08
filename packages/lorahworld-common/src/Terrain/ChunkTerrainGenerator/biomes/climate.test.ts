import { describe, it, expect } from "bun:test";
import { hashStringToSeed } from "../noise";
import {
  BIOME_DEFINITIONS,
  BIOME_IDS,
  CLIMATE_BANDS,
  CLIMATE_LAND_BIOMES,
  COLD_MAX_TEMPERATURE,
  HOT_MIN_TEMPERATURE,
  MOISTURE_BANDS,
  TEMPERATURE_LAPSE_PER_LEVEL,
  biomeChunkHeightLevel,
  chunkClimateBand,
  chunkMoisture,
  chunkSeaLevelTemperature,
  chunkTemperature,
  climateBandForTemperature,
  moistureBandForMoisture,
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
    for (let x = -50; x <= 50; x++) {
      for (let y = -50; y <= 50; y++) {
        const moisture = chunkMoisture(SEED, x, y);
        const temperature = chunkSeaLevelTemperature(SEED, x, y);
        expect(moisture).toBeGreaterThanOrEqual(0);
        expect(moisture).toBeLessThan(1);
        expect(temperature).toBeGreaterThanOrEqual(0);
        expect(temperature).toBeLessThan(1);
        pairs.add(
          `${moistureBandForMoisture(moisture)}/${climateBandForTemperature(temperature)}`,
        );
      }
    }
    // Every (moisture, climate) combination occurs: the fields are not
    // just one noise field read twice.
    expect(pairs.size).toBe(CLIMATE_BANDS.length * MOISTURE_BANDS.length);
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

  it("is deterministic in the seed", () => {
    expect(chunkTemperature(SEED, 12, -7)).toBe(chunkTemperature(SEED, 12, -7));
    expect(chunkTemperature(SEED + 1, 12, -7)).not.toBe(
      chunkTemperature(SEED, 12, -7),
    );
  });
});
