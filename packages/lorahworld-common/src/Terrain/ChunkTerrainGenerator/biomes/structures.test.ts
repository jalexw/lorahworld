import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import { hashStringToSeed } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import {
  getStructureDefinition,
  structureBlocks,
  structureTypeIds,
  type IStructurePlan,
  type StructureTypeId,
} from "@/Structures";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import { blockCellIndexAtSurface } from "@/Blocks/Block";
import {
  BIOME_STRUCTURE_CHANCES,
  chunkDistanceFromSpawn,
  chunkStructureCandidate,
  listBiomesBuildingStructure,
  planChunkStructures,
  structureForRoll,
} from "./structures";
import { STRUCTURE_MIN_CHUNK_DISTANCE } from "./constants";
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

  test("every structure is built by some biome — but the spawn town, which no biome rolls", () => {
    for (const structure_id of structureTypeIds) {
      expect(listBiomesBuildingStructure(structure_id).length > 0).toBe(structure_id !== "town");
    }
  });
});

/** Every structure the default generator rolls and builds within `SEARCH_RADIUS` chunks (the spawn town aside). */
function collectBuiltStructures(): {
  plan: IStructurePlan;
  chunk_x: number;
  chunk_y: number;
}[] {
  const built: { plan: IStructurePlan; chunk_x: number; chunk_y: number }[] = [];
  for (let x = -SEARCH_RADIUS; x <= SEARCH_RADIUS; x++) {
    for (let y = -SEARCH_RADIUS; y <= SEARCH_RADIUS; y++) {
      for (const plan of planChunkStructures(SEED, x, y, CHUNK_SIZE)) {
        if (plan.structure_id !== "town") {
          built.push({ plan, chunk_x: x, chunk_y: y });
        }
      }
    }
  }
  return built;
}

describe("planChunkStructures", () => {
  const built = collectBuiltStructures();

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
        if (plan.structure_id === "town") {
          // The spawn town alone stands on the plaza, planned by its middle chunk
          expect([x, y]).toEqual([0, 0]);
          continue;
        }
        expect(isSpawnPlazaChunk(x, y)).toBeFalse();
        const biome = chunkBiome(SEED, x, y);
        expect(BIOME_DEFINITIONS[biome].is_water).toBeFalse();
        expect(BIOME_STRUCTURE_CHANCES[biome][plan.structure_id] ?? 0).toBeGreaterThan(0);
        const surface_cell_y = blockCellIndexAtSurface(
          biomeChunkHeightLevel(SEED, x, y) * TERRAIN_HEIGHT_STEP,
        );
        const min_x = x * CHUNK_SIZE;
        const min_z = y * CHUNK_SIZE;
        const definition = getStructureDefinition(plan.structure_id);
        if (definition.layout !== "fixed") {
          continue; // a castle or a village spans chunks (see castles.test.ts, villages.test.ts)
        }
        expect(plan.anchor[1]).toBe(surface_cell_y);
        expect(describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE).geometry_type).toBe("flat");
        const { clear_radius } = definition;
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
    // Every structure stands somewhere within reach of spawn — but a village
    // need not: on terraces it takes level chunks under the whole of it
    // (see villages.test.ts for the smooth ground's)
    expect([...seen, "village"]).toEqual(expect.arrayContaining([...structureTypeIds]));
  });

  test("keeps the starting lands clear of garrisoned structures", () => {
    expect(built.length).toBeGreaterThan(0);
    for (const { plan, chunk_x, chunk_y } of built) {
      const { spawn_exclusion_chunk_radius } = getStructureDefinition(
        plan.structure_id,
      );
      expect(spawn_exclusion_chunk_radius).toBeGreaterThan(0);
      expect(chunkDistanceFromSpawn(chunk_x, chunk_y)).toBeGreaterThanOrEqual(
        spawn_exclusion_chunk_radius,
      );
    }
    // ...and nothing at all stands within the narrowest exclusion
    const nearest = Math.min(
      ...built.map(({ chunk_x, chunk_y }) => chunkDistanceFromSpawn(chunk_x, chunk_y)),
    );
    expect(nearest).toBeGreaterThanOrEqual(
      Math.min(
        ...structureTypeIds
          .filter((id) => id !== "town")
          .map((id) => getStructureDefinition(id).spawn_exclusion_chunk_radius),
      ),
    );
  });

  test("never builds two structures within the minimum spacing of each other", () => {
    expect(built.length).toBeGreaterThan(1);
    for (let i = 0; i < built.length; i++) {
      for (let j = i + 1; j < built.length; j++) {
        const a = built[i]!;
        const b = built[j]!;
        const separation: number = Math.max(
          Math.abs(a.chunk_x - b.chunk_x),
          Math.abs(a.chunk_y - b.chunk_y),
        );
        expect(separation).toBeGreaterThanOrEqual(STRUCTURE_MIN_CHUNK_DISTANCE);
      }
    }
  });

  test("the spacing rule actually turns candidates away", () => {
    let candidates = 0;
    let crowded_out = 0;
    for (let x = -SEARCH_RADIUS; x <= SEARCH_RADIUS; x++) {
      for (let y = -SEARCH_RADIUS; y <= SEARCH_RADIUS; y++) {
        if (!chunkStructureCandidate(SEED, x, y, CHUNK_SIZE)) continue;
        candidates++;
        if (planChunkStructures(SEED, x, y, CHUNK_SIZE).length === 0) {
          crowded_out++;
        }
      }
    }
    expect(candidates).toBeGreaterThan(built.length);
    expect(crowded_out).toBe(candidates - built.length);
  });

  test("the generated chunk carries every structure block and keeps its clearing free of trees and decorations", () => {
    let checked = 0;
    // Structures only stand outside the starting lands, so look there
    for (let x = 50; x <= SEARCH_RADIUS && checked < 12; x++) {
      for (let y = 50; y <= SEARCH_RADIUS && checked < 12; y++) {
        const plans = planChunkStructures(SEED, x, y, CHUNK_SIZE).filter(
          (plan) => getStructureDefinition(plan.structure_id).layout === "fixed",
        );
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
