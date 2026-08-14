import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import {
  DEFAULT_TERRAIN_GENERATOR_ID,
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
  listTerrainGenerators,
  resolveTerrainGenerator,
} from "./registry";

const terrainGeneratorIdSchema = createTerrainGeneratorIdSchema(z);

describe("terrain generator registry", () => {
  test("the default generator is registered and resolved without an id", () => {
    expect(isKnownTerrainGeneratorId(DEFAULT_TERRAIN_GENERATOR_ID)).toBe(true);
    expect(resolveTerrainGenerator().id).toBe(DEFAULT_TERRAIN_GENERATOR_ID);
  });

  test("listTerrainGenerators lists every registered generator once", () => {
    expect(
      listTerrainGenerators().map((generator) => generator.id),
    ).toEqual([...listTerrainGeneratorIds()]);
  });

  test("every generator carries a valid id and display metadata", () => {
    for (const generator of listTerrainGenerators()) {
      expect(terrainGeneratorIdSchema.safeParse(generator.id).success).toBe(
        true,
      );
      expect(generator.display_name.length).toBeGreaterThan(0);
      expect(generator.description.length).toBeGreaterThan(0);
      expect(resolveTerrainGenerator(generator.id)).toBe(generator);
    }
  });
});
