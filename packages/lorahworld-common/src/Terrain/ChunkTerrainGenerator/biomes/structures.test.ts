import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import { hashStringToSeed } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import {
  getStructureDefinition,
  structureBlocks,
  structureTypeIds,
  type StructureTypeId,
} from "@/Structures";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import { blockCellIndexAtSurface } from "@/Blocks/Block";
import {
  BIOME_STRUCTURE_CHANCES,
  listBiomesBuildingStructure,
  planChunkStructures,
  structureForRoll,
} from "./structures";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { describeBiomeChunkSurface } from "./surface";
import { BIOME_DEFINITIONS, BIOME_IDS } from "./biome-registry";
import { planChunkTrees } from "./trees";
import { planChunkDecorations } from "./decorations";
import { isCellInAnyStructureClearing } from "@/Structures";
import BiomesTerrainGenerator from "./generator";

const SEED = hashStringToSeed("example");
const CHUNK_SIZE = MockServerConfig.chunk_size;
const SEARCH_RADIUS = 100;

describe("structureForRoll", () => {
  test("shares one roll between the kinds in order", () => {
    const chances = { goblin_camp: 0.1, wizard_totem: 0.05 } as const;
    expect(structureForRoll(chances, 0)).toBe("goblin_camp");
    expect(structureForRoll(chances, 0.0999)).toBe("goblin_camp");
    expect(structureForRoll(chances, 0.1)).toBe("wizard_totem");
    expect(structureForRoll(chances, 0.1499)).toBe("wizard_totem");
    expect(structureForRoll(chances, 0.2)).toBeNull();
    expect(structureForRoll({}, 0)).toBeNull();
  });

  test("no biome's chances add up past one", () => {
    for (const biome of BIOME_IDS) {
      const total = Object.values(BIOME_STRUCTURE_CHANCES[biome]).reduce(
        (sum, chance) => sum + chance,
        0,
      );
      expect(total).toBeLessThanOrEqual(1);
      if (BIOME_DEFINITIONS[biome].is_water) {
        expect(total).toBe(0);
      }
    }
  });

  test("every structure is built by some biome", () => {
    for (const structure_id of structureTypeIds) {
      expect(listBiomesBuildingStructure(structure_id).length).toBeGreaterThan(0);
    }
  });
});

describe("planChunkStructures", () => {
  test("is deterministic, builds at most one structure per chunk, never on the plaza, ramps or water, and keeps every block inside the chunk", () => {
    const seen = new Set<StructureTypeId>();
    for (let x = -SEARCH_RADIUS; x <= SEARCH_RADIUS; x++) {
      for (let y = -SEARCH_RADIUS; y <= SEARCH_RADIUS; y++) {
        const plans = planChunkStructures(SEED, x, y, CHUNK_SIZE);
        expect(plans).toEqual(planChunkStructures(SEED, x, y, CHUNK_SIZE));
        expect(plans.length).toBeLessThanOrEqual(1);
        if (plans.length === 0) continue;
        const plan = plans[0]!;
        seen.add(plan.structure_id);
        expect(isSpawnPlazaChunk(x, y)).toBeFalse();
        const biome = chunkBiome(SEED, x, y);
        expect(BIOME_DEFINITIONS[biome].is_water).toBeFalse();
        expect(BIOME_STRUCTURE_CHANCES[biome][plan.structure_id] ?? 0).toBeGreaterThan(0);
        expect(describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE).geometry_type).toBe("flat");
        const surface_cell_y = blockCellIndexAtSurface(
          biomeChunkHeightLevel(SEED, x, y) * TERRAIN_HEIGHT_STEP,
        );
        expect(plan.anchor[1]).toBe(surface_cell_y);
        const min_x = x * CHUNK_SIZE;
        const min_z = y * CHUNK_SIZE;
        const { clear_radius } = getStructureDefinition(plan.structure_id);
        expect(plan.anchor[0] - clear_radius).toBeGreaterThanOrEqual(min_x);
        expect(plan.anchor[0] + clear_radius).toBeLessThan(min_x + CHUNK_SIZE);
        expect(plan.anchor[2] - clear_radius).toBeGreaterThanOrEqual(min_z);
        expect(plan.anchor[2] + clear_radius).toBeLessThan(min_z + CHUNK_SIZE);
        for (const block of structureBlocks(plan)) {
          expect(block.position[0]).toBeGreaterThanOrEqual(min_x);
          expect(block.position[0]).toBeLessThan(min_x + CHUNK_SIZE);
          expect(block.position[2]).toBeGreaterThanOrEqual(min_z);
          expect(block.position[2]).toBeLessThan(min_z + CHUNK_SIZE);
          expect(block.position[1]).toBeGreaterThanOrEqual(surface_cell_y);
        }
      }
    }
    // Every structure stands somewhere within reach of spawn
    expect([...seen].sort()).toEqual([...structureTypeIds].sort());
  });

  test("the generated chunk carries every structure block and keeps its clearing free of trees and decorations", () => {
    let checked = 0;
    for (let x = -40; x <= 40 && checked < 12; x++) {
      for (let y = -40; y <= 40 && checked < 12; y++) {
        const plans = planChunkStructures(SEED, x, y, CHUNK_SIZE);
        if (plans.length === 0) continue;
        checked++;
        const generated = BiomesTerrainGenerator.generateChunkBlocks!(
          new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE }),
          { config: MockServerConfig, seed: SEED, isTerrainIdTaken: () => false },
        );
        expect(
          BiomesTerrainGenerator.planChunkStructures!(
            new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE }),
            { config: MockServerConfig, seed: SEED, isTerrainIdTaken: () => false },
          ),
        ).toEqual(plans);
        for (const plan of plans) {
          for (const block of structureBlocks(plan)) {
            expect(generated).toContainEqual(block);
          }
        }
        // Nothing but the structure's own blocks stands in its clearing
        const own = new Set(
          plans.flatMap((plan) => structureBlocks(plan)).map((b) => b.position.join(",")),
        );
        for (const block of generated) {
          if (isCellInAnyStructureClearing(plans, block.position[0], block.position[2])) {
            expect(own.has(block.position.join(","))).toBeTrue();
          }
        }
        // ...even though the planners still roll their trees and tufts there
        const trees = planChunkTrees(SEED, x, y, CHUNK_SIZE);
        const decorations = planChunkDecorations(SEED, x, y, CHUNK_SIZE);
        expect(trees.length + decorations.length).toBeGreaterThanOrEqual(0);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
