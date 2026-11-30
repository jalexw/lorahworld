import { describe, expect, test } from "bun:test";
// The registry first: it settles the generators' import order
import { resolveTerrainGenerator } from "../registry";
import ChunkCoordinates from "@/ChunkCoordinates";
import MockServerConfig from "@/tests/MockServerConfig";
import { blockCellKey } from "@/Blocks/Block";
import { getStructureDefinition, structureBlocks, structureFootprint, type IStructurePlan } from "@/Structures";
import { heightfieldCellSurface, heightfieldVertexHeight } from "@/Terrain/heightfield";
import type { HeightfieldTerrainDefinition } from "@/Terrain";
import { villageSurfaceAt } from "@/Villages/village-ground";
import { hashStringToSeed } from "../noise";
import { BIOMES_TERRAIN_GENERATOR_ID } from "./constants";
import { SMOOTH_BIOMES_TERRAIN_GENERATOR_ID, spawnPlazaHeight } from "./smooth";
import type { IChunkTerrainGenerator, IGenerateChunkTerrainContext } from "../IChunkTerrainGenerator";

const CHUNK_SIZE = 10;
const config = { ...MockServerConfig, chunk_size: CHUNK_SIZE };
const context = (seed: number): IGenerateChunkTerrainContext => ({ config, seed, isTerrainIdTaken: () => false });
const chunk = (x: number, y: number) => new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE });

/** Where players appear in a world (see `generateRandomSpawnLocation`), with a body's room round it. */
const SPAWN_GROUND = { min_x: -5, max_x: 5, min_z: -1, max_z: 9 };

function generator(id: string): IChunkTerrainGenerator {
  return resolveTerrainGenerator(id as never)!;
}

describe("the spawn town", () => {
  for (const id of [SMOOTH_BIOMES_TERRAIN_GENERATOR_ID, BIOMES_TERRAIN_GENERATOR_ID]) {
    test(`stands round every ${id} world's spawn, its spawn ground level, open and empty`, () => {
      for (const world of ["lorahworld", "hills-a", "waterworld4", "spawn-town"]) {
        const seed = hashStringToSeed(world);
        const gen = generator(id);
        const [town] = gen.planChunkStructures!(chunk(0, 0), context(seed));
        expect(town?.structure_id).toBe("town");
        expect(town!.anchor).toEqual([
          0,
          id === SMOOTH_BIOMES_TERRAIN_GENERATOR_ID ? spawnPlazaHeight(seed, CHUNK_SIZE) : 0,
          0,
        ]);
        // Nothing stands on the ground players appear on, in any chunk it reaches
        for (let cx = -1; cx <= 0; cx++) {
          for (let cy = -1; cy <= 0; cy++) {
            for (const block of gen.generateChunkBlocks!(chunk(cx, cy), context(seed))) {
              const [x, , z] = block.position;
              expect(
                x >= SPAWN_GROUND.min_x && x <= SPAWN_GROUND.max_x && z >= SPAWN_GROUND.min_z && z <= SPAWN_GROUND.max_z,
              ).toBe(false);
            }
          }
        }
        // ...and every chunk of the town lays exactly its share of the town
        const footprint = structureFootprint(town!);
        const expected = new Set(structureBlocks(town!).map((block) => blockCellKey(...block.position)));
        const laid = new Set<string>();
        for (let cx = Math.floor(footprint.min_x / CHUNK_SIZE); cx <= Math.floor(footprint.max_x / CHUNK_SIZE); cx++) {
          for (let cy = Math.floor(footprint.min_z / CHUNK_SIZE); cy <= Math.floor(footprint.max_z / CHUNK_SIZE); cy++) {
            for (const block of gen.generateChunkBlocks!(chunk(cx, cy), context(seed))) {
              laid.add(blockCellKey(...block.position));
            }
          }
        }
        expect([...expected].filter((key) => !laid.has(key))).toEqual([]);
      }
    });
  }
});

/** The villages the default generator plans within `radius` chunks of spawn. */
function villagesNearSpawn(seed: number, radius: number): IStructurePlan[] {
  const gen = generator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID);
  const plans: IStructurePlan[] = [];
  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      plans.push(...gen.planChunkStructures!(chunk(x, y), context(seed)).filter((plan) => plan.structure_id === "village"));
    }
  }
  return plans;
}

describe("villages in the wilds", () => {
  const seed = hashStringToSeed("lorahworld");
  const villages = villagesNearSpawn(seed, 40);

  test("stand within a day's walk of spawn, but not on the town's doorstep", () => {
    expect(villages.length).toBeGreaterThan(2);
    for (const village of villages) {
      expect(Math.hypot(village.anchor[0], village.anchor[2]) / CHUNK_SIZE).toBeGreaterThan(10);
    }
  });

  test("stand on ground levelled to their floor, their square gravel, their roads dirt, no tree among them", () => {
    const gen = generator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID);
    for (const village of villages.slice(0, 3)) {
      const definition = getStructureDefinition("village");
      if (definition.layout !== "village" || !village.village) throw new Error("not a village");
      const footprint = structureFootprint(village);
      const expected = new Set(structureBlocks(village).map((block) => blockCellKey(...block.position)));
      let laid = 0;
      for (let cx = Math.floor(footprint.min_x / CHUNK_SIZE); cx <= Math.floor(footprint.max_x / CHUNK_SIZE); cx++) {
        for (let cy = Math.floor(footprint.min_z / CHUNK_SIZE); cy <= Math.floor(footprint.max_z / CHUNK_SIZE); cy++) {
          const tile = gen.generateChunkTerrain(chunk(cx, cy), context(seed))[0] as HeightfieldTerrainDefinition;
          for (let j = 0; j < CHUNK_SIZE; j++) {
            for (let i = 0; i < CHUNK_SIZE; i++) {
              const x = cx * CHUNK_SIZE + i;
              const z = cy * CHUNK_SIZE + j;
              if (x < footprint.min_x || x > footprint.max_x || z < footprint.min_z || z > footprint.max_z) continue;
              expect(heightfieldVertexHeight(tile, i, j)).toBe(village.anchor[1]);
              const surface = villageSurfaceAt(definition, village.village, x, z);
              if (surface) {
                expect(heightfieldCellSurface(tile, i, j)).toBe(surface);
              }
            }
          }
          for (const block of gen.generateChunkBlocks!(chunk(cx, cy), context(seed))) {
            const [x, , z] = block.position;
            if (x < footprint.min_x || x > footprint.max_x || z < footprint.min_z || z > footprint.max_z) continue;
            if (expected.has(blockCellKey(...block.position))) {
              laid++;
              continue;
            }
            // Wildflowers and grass may grow between the houses — no tree, no boulder
            expect(block.block_type.endsWith("LOG")).toBe(false);
            expect(block.block_type.endsWith("LEAVES")).toBe(false);
            expect(block.block_type).not.toBe("STONE");
          }
        }
      }
      expect(laid).toBe(expected.size);
    }
  });
});
