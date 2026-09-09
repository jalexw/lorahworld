import { describe, it, expect } from "bun:test";
import { fractalValueNoise2d, hashStringToSeed } from "../noise";
import {
  BIOME_DEFINITIONS,
  BIOME_IDS,
  BIOME_V1_NOISE_TUNING,
  CLIMATE_BANDS,
  CHERRY_GROVE_MAX_SPOOKINESS,
  CLIMATE_LAND_BIOMES,
  COLD_MAX_TEMPERATURE,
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
  moistureBandForMoisture,
  spookinessBandForSpookiness,
} from "./index";

const SEED = hashStringToSeed("example");
// The climate logic is the same at every scale; these run at biome_v1's.
const TUNING = BIOME_V1_NOISE_TUNING;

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
    for (let x = -50; x <= 50; x++) {
      for (let y = -50; y <= 50; y++) {
        const moisture = chunkMoisture(SEED, x, y, TUNING);
        const temperature = chunkSeaLevelTemperature(SEED, x, y, TUNING);
        const spookiness = chunkSpookiness(SEED, x, y, TUNING);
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
        const level = Math.max(0, biomeChunkHeightLevel(SEED, x, y, TUNING));
        expect(chunkTemperature(SEED, x, y, TUNING)).toBeCloseTo(
          chunkSeaLevelTemperature(SEED, x, y, TUNING) -
            level * TEMPERATURE_LAPSE_PER_LEVEL,
          9,
        );
        expect(chunkClimateBand(SEED, x, y, TUNING)).toBe(
          climateBandForTemperature(chunkTemperature(SEED, x, y, TUNING)),
        );
      }
    }
  });

  it("keeps every level below the old ceiling of 8 exactly where it was, and lets peaks climb past it", () => {
    // The generator's original mapping: eleven bands over -2..8 with the
    // stretched noise clamped, so everything above the eleventh band was
    // one flat plateau at level 8.
    const OLD_MAX = 8;
    const oldLevel = (x: number, y: number): number => {
      const noise = fractalValueNoise2d(SEED, x, y, [
        { period: 12, amplitude: 0.6 },
        { period: 4, amplitude: 0.4 },
      ]);
      const shaped = Math.min(Math.max((noise - 0.5) * 2.4 + 0.5, 0), 0.999999);
      const level = Math.floor(shaped * 11) - 2;
      return level < 0 ? OCEAN_HEIGHT_LEVEL : Math.min(level, OLD_MAX);
    };
    let above_old_ceiling = 0;
    let highest = 0;
    for (let x = -80; x <= 80; x++) {
      for (let y = -80; y <= 80; y++) {
        if (Math.abs(x) <= 1 && Math.abs(y) <= 1) continue; // spawn plaza
        const level = biomeChunkHeightLevel(SEED, x, y, TUNING);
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
    expect(chunkTemperature(SEED, 12, -7, TUNING)).toBe(chunkTemperature(SEED, 12, -7, TUNING));
    expect(chunkTemperature(SEED + 1, 12, -7, TUNING)).not.toBe(
      chunkTemperature(SEED, 12, -7, TUNING),
    );
  });
});
