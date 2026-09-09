import { describe, it, expect } from "bun:test";
import { z } from "zod";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import { hashStringToSeed } from "../noise";
import {
  DEFAULT_TERRAIN_GENERATOR_ID,
  listTerrainGenerators,
  resolveTerrainGenerator,
} from "../registry";
import {
  BIOME_GENERATOR_VARIANTS,
  BIOME_V1_GENERATOR_VARIANT,
  BIOME_V2_GENERATOR_VARIANT,
  BiomesTerrainGenerator,
  BiomesV2TerrainGenerator,
  biomeNoiseTuningForGenerator,
} from "./generators";
import {
  BIOMES_TERRAIN_GENERATOR_ID,
  BIOMES_V2_TERRAIN_GENERATOR_ID,
} from "./constants";
import { BIOME_V1_NOISE_TUNING, BIOME_V2_NOISE_TUNING } from "./noise-tuning";
import { chunkBiome } from "./climate";

const generatorIdSchema = createTerrainGeneratorIdSchema(z);

describe("biome generator variants", () => {
  it("registers both scales under valid ids, with the large one as the default", () => {
    expect(BiomesTerrainGenerator.id).toBe(BIOMES_TERRAIN_GENERATOR_ID);
    expect(BiomesV2TerrainGenerator.id).toBe(BIOMES_V2_TERRAIN_GENERATOR_ID);
    for (const variant of BIOME_GENERATOR_VARIANTS) {
      expect(generatorIdSchema.safeParse(variant.id).success).toBe(true);
      expect(resolveTerrainGenerator(variant.id).id).toBe(variant.id);
      expect(listTerrainGenerators().map((g) => g.id)).toContain(variant.id);
    }
    expect(DEFAULT_TERRAIN_GENERATOR_ID).toBe(BIOMES_V2_TERRAIN_GENERATOR_ID);
    expect(resolveTerrainGenerator().id).toBe(BIOMES_V2_TERRAIN_GENERATOR_ID);
  });

  it("maps each variant to its noise tuning", () => {
    expect(BIOME_V1_GENERATOR_VARIANT.tuning).toBe(BIOME_V1_NOISE_TUNING);
    expect(BIOME_V2_GENERATOR_VARIANT.tuning).toBe(BIOME_V2_NOISE_TUNING);
    expect(biomeNoiseTuningForGenerator(BIOMES_TERRAIN_GENERATOR_ID)).toBe(
      BIOME_V1_NOISE_TUNING,
    );
    expect(biomeNoiseTuningForGenerator(BIOMES_V2_TERRAIN_GENERATOR_ID)).toBe(
      BIOME_V2_NOISE_TUNING,
    );
    expect(biomeNoiseTuningForGenerator("hills_v1")).toBeNull();
    // Each variant tells players what it is
    expect(BIOME_V1_GENERATOR_VARIANT.display_name).not.toBe(
      BIOME_V2_GENERATOR_VARIANT.display_name,
    );
    expect(BIOME_V1_GENERATOR_VARIANT.description).not.toBe(
      BIOME_V2_GENERATOR_VARIANT.description,
    );
  });

  it("rolls a different world at the large scale while keeping the shared spawn plaza", () => {
    const SEED = hashStringToSeed("example");
    let differing = 0;
    for (let x = -30; x <= 30; x++) {
      for (let y = -30; y <= 30; y++) {
        const v1 = chunkBiome(SEED, x, y, BIOME_V1_NOISE_TUNING);
        const v2 = chunkBiome(SEED, x, y, BIOME_V2_NOISE_TUNING);
        if (Math.abs(x) <= 1 && Math.abs(y) <= 1) {
          expect(v1).toBe("plains");
          expect(v2).toBe("plains");
        } else if (v1 !== v2) {
          differing++;
        }
      }
    }
    expect(differing).toBeGreaterThan(0);
  });
});
