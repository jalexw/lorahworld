import { describe, expect, test } from "bun:test";
// The registry first: it settles the generators' import order
import { resolveTerrainGenerator } from "../registry";
import ChunkCoordinates from "@/ChunkCoordinates";
import MockServerConfig from "@/tests/MockServerConfig";
import { blockCellKey } from "@/Blocks/Block";
import { getStructureDefinition, structureBlocks, structureFootprint, type IStructurePlan } from "@/Structures";
import {
  heightfieldCellGround,
  heightfieldCellSurface,
  heightfieldGroundHeightAt,
  heightfieldRestingCellY,
  heightfieldVertexHeight,
} from "@/Terrain/heightfield";
import type { IVillageStructureDefinition } from "@/Structures/StructureType";
import {
  levelVillagePads,
  rectContainsCell,
  villageBuildingRect,
  villageClearing,
  VILLAGE_RESTING_LIFT,
  villageElevation,
  villageLayoutPads,
  villageMaxReach,
  villagePlanLayout,
  villageResidentNpcs,
  villageSiteStartRange,
  villageSketchHeightAt,
} from "@/Villages";
import type { HeightfieldTerrainDefinition } from "@/Terrain";
import { villageSurfaceAt } from "@/Villages/village-ground";
import { hashStringToSeed } from "../noise";
import { SPAWN_PLAZA_CHUNK_RADIUS } from "../hills-terrain-generator";
import { BIOMES_TERRAIN_GENERATOR_ID, STRUCTURE_MIN_CHUNK_DISTANCE } from "./constants";
import { VILLAGE_NEIGHBOUR_GAP, planBiomeSpawnTown, planBiomeVillageSite, villageSiteSpan } from "./village-sites";
import { terracedBiomeStructureGround } from "./chunk-ground";
import { chunkBiome } from "./climate";
import { smoothChunkBiome } from "./smooth/biome";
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

describe("the spawn town's ground", () => {
  test("is dead level where players appear", () => {
    const gen = generator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID);
    for (const world of ["lorahworld", "hills-a", "waterworld4", "spawn-town"]) {
      const seed = hashStringToSeed(world);
      const ground = tileReader(gen, seed);
      for (let x = SPAWN_GROUND.min_x; x <= SPAWN_GROUND.max_x + 1; x++) {
        for (let z = SPAWN_GROUND.min_z; z <= SPAWN_GROUND.max_z + 1; z++) {
          expect(ground.vertexAt(x, z)).toBe(spawnPlazaHeight(seed, CHUNK_SIZE));
        }
      }
    }
  });

  test("lies wholly on the plaza on biome_v1's terraces", () => {
    const gen = generator(BIOMES_TERRAIN_GENERATOR_ID);
    for (const world of ["lorahworld", "hills-a", "waterworld4", "spawn-town"]) {
      const [town] = gen.planChunkStructures!(chunk(0, 0), context(hashStringToSeed(world)));
      const footprint = structureFootprint(town!);
      expect(town!.village!.max_extent).toBe(38);
      expect(Math.min(footprint.min_x, footprint.min_z)).toBeGreaterThanOrEqual(-SPAWN_PLAZA_CHUNK_RADIUS * CHUNK_SIZE);
      expect(Math.max(footprint.max_x, footprint.max_z)).toBeLessThan((SPAWN_PLAZA_CHUNK_RADIUS + 1) * CHUNK_SIZE);
    }
  });
});

/** The ground a generator lays, read at world points. */
function tileReader(gen: IChunkTerrainGenerator, seed: number) {
  const tiles = new Map<string, HeightfieldTerrainDefinition>();
  const tileOf = (cx: number, cz: number): HeightfieldTerrainDefinition => {
    const key = `${cx},${cz}`;
    let tile = tiles.get(key);
    if (!tile) {
      tile = gen.generateChunkTerrain(chunk(cx, cz), context(seed))[0] as HeightfieldTerrainDefinition;
      tiles.set(key, tile);
    }
    return tile;
  };
  const at = (x: number, z: number) => tileOf(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
  return {
    tileOf,
    at,
    vertexAt: (x: number, z: number): number => {
      const tile = at(x, z);
      return heightfieldVertexHeight(tile, x - tile.origin[0], z - tile.origin[2]);
    },
  };
}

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

describe("a village's room", () => {
  test("is its own: the widest one ends short of the chunks the next structure may stand in", () => {
    const definition = getStructureDefinition("village") as IVillageStructureDefinition;
    const widest = villageMaxReach(definition) * 2 + 1;
    const span = villageSiteSpan(CHUNK_SIZE);
    expect(span + VILLAGE_NEIGHBOUR_GAP).toBe(STRUCTURE_MIN_CHUNK_DISTANCE * CHUNK_SIZE);
    // Not clamped: wherever its footprint starts, all of it lies within the span
    expect(span - widest + 1).toBeGreaterThanOrEqual(1);
    expect(villageSiteStartRange(definition, CHUNK_SIZE, span) - 1 + widest).toBeLessThanOrEqual(span);
  });
});

describe("a village's biome", () => {
  const definition = getStructureDefinition("village") as IVillageStructureDefinition;
  const seed = hashStringToSeed("lorahworld");

  test("is its centre's on biome_v1's terraces, whichever chunk rolled it", () => {
    // Its real terraces are hardly ever level under a whole village: level ones, in its own biomes
    const ground = {
      ...terracedBiomeStructureGround,
      villageLand: () => ({ kind: "terraced", chunk: () => ({ buildable: true, base_cell_y: 2, top_cell_y: 2 }) }) as const,
    };
    let elsewhere = 0;
    for (let x = 20; x < 60; x += 4) {
      const site = planBiomeVillageSite(definition, seed, x, -x, CHUNK_SIZE, ground)!.village!;
      expect(site.biome).toBe(chunkBiome(seed, Math.floor(site.centre_x / CHUNK_SIZE), Math.floor(site.centre_z / CHUNK_SIZE)));
      elsewhere += Number(site.biome !== chunkBiome(seed, x, -x));
    }
    expect(elsewhere).toBeGreaterThan(0);
  });

  test("is none for the spawn town, which stands on its plaza", () => {
    expect(planBiomeSpawnTown(seed, CHUNK_SIZE, terracedBiomeStructureGround).village!.biome).toBeUndefined();
    const [town] = generator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID).planChunkStructures!(chunk(0, 0), context(seed));
    expect(town!.village!.biome).toBeUndefined();
  });
});

describe("villages in the wilds", () => {
  const seed = hashStringToSeed("lorahworld");
  const villages = villagesNearSpawn(seed, 40);

  test("stand within a day's walk of spawn, but not on the town's doorstep", () => {
    expect(villages.length).toBeGreaterThan(2);
    for (const village of villages) {
      expect(Math.hypot(village.anchor[0], village.anchor[2]) / CHUNK_SIZE).toBeGreaterThan(10);
    }
  });

  test("know the biome their centre lies in", () => {
    for (const { village: site } of villages) {
      const [cx, cz] = [site!.centre_x, site!.centre_z].map((at) => Math.floor(at / CHUNK_SIZE)) as [number, number];
      expect(site!.biome).toBe(smoothChunkBiome(seed, cx, cz, CHUNK_SIZE));
    }
  });

  const gen = generator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID);
  const ground = tileReader(gen, seed);
  const definition = getStructureDefinition("village") as IVillageStructureDefinition;

  test("lay every pad flat at its level, and stand every building on its own", () => {
    for (const { village: site } of villages) {
      const elevation = villageElevation(definition, site!);
      const pads = villageLayoutPads(villagePlanLayout(definition, site!));
      const levelled = levelVillagePads(pads, site!.floor_y, (x, z) =>
        villageSketchHeightAt(site!.ground!, site!.centre_x + x, site!.centre_z + z),
      );
      levelled.forEach(({ core, level }, index) => {
        for (const rect of core) {
          for (let x = rect.min_x; x <= rect.max_x + 1; x++) {
            for (let z = rect.min_z; z <= rect.max_z + 1; z++) {
              expect(ground.vertexAt(site!.centre_x + x, site!.centre_z + z)).toBe(level);
            }
          }
        }
        const building = pads[index]!.building;
        if (building) {
          expect(elevation.buildingY(building)).toBe(level);
        }
      });
    }
  });

  test("rest every block and every villager on the ground, wherever the land takes them", () => {
    for (const village of villages) {
      const site = village.village!;
      const layout = villagePlanLayout(definition, site);
      const elevation = villageElevation(definition, site);
      const lowest = new Map<string, number>();
      for (const { position: [x, y, z] } of structureBlocks(village)) {
        const key = `${x},${z}`;
        lowest.set(key, Math.min(lowest.get(key) ?? Infinity, y));
      }
      for (const building of [layout.centrepiece, ...layout.stalls, ...layout.buildings]) {
        const rect = villageBuildingRect(building);
        const bottoms: number[] = [];
        for (let x = rect.min_x; x <= rect.max_x; x++) {
          for (let z = rect.min_z; z <= rect.max_z; z++) {
            const bottom = lowest.get(`${site.centre_x + x},${site.centre_z + z}`);
            if (bottom !== undefined) bottoms.push(bottom);
          }
        }
        expect(Math.min(...bottoms)).toBe(elevation.buildingY(building));
      }
      for (const [lx, lz] of layout.lamp_posts) {
        const [x, z] = [site.centre_x + lx, site.centre_z + lz];
        const tile = ground.at(x, z);
        const { min, max } = heightfieldCellGround(tile, x - tile.origin[0], z - tile.origin[2]);
        expect(lowest.get(`${x},${z}`)).toBe(Math.floor(min + VILLAGE_RESTING_LIFT));
        // ...in the cell anything planted there would rest in — or the one above, where that would bury
        // it nearly to its top — but at the mouth of a stepped gap between houses
        if (max - min <= 0.5 + 1e-9) {
          const lifted = min - Math.floor(min + 1e-6) >= 1 - VILLAGE_RESTING_LIFT ? 1 : 0;
          expect(elevation.cellY(lx, lz) - heightfieldRestingCellY(tile, x, z)!).toBe(lifted);
        }
      }
      for (const { position: [x, y, z] } of villageResidentNpcs(definition, site)) {
        expect(y).toBeCloseTo(heightfieldGroundHeightAt(ground.at(x, z), x, z)!, 6);
      }
    }
  });

  test("some climb a hillside, and none meets the land about it at a cliff", () => {
    const rises = villages.map((village) => {
      const footprint = structureFootprint(village);
      let [lowest, highest] = [Infinity, -Infinity];
      for (let x = footprint.min_x - 9; x <= footprint.max_x + 9; x++) {
        for (let z = footprint.min_z - 9; z <= footprint.max_z + 9; z++) {
          const height = ground.vertexAt(x, z);
          expect(Math.abs(ground.vertexAt(x + 1, z) - height)).toBeLessThan(2.2);
          expect(Math.abs(ground.vertexAt(x, z + 1) - height)).toBeLessThan(2.2);
          if (x >= footprint.min_x && x <= footprint.max_x && z >= footprint.min_z && z <= footprint.max_z) {
            lowest = Math.min(lowest, height);
            highest = Math.max(highest, height);
          }
        }
      }
      return highest - lowest;
    });
    expect(Math.max(...rises)).toBeGreaterThan(3);
  });

  test("shape neighbouring tiles alike along their borders", () => {
    for (const village of villages) {
      const footprint = structureFootprint(village);
      for (let cx = Math.floor(footprint.min_x / CHUNK_SIZE) - 1; cx <= Math.floor(footprint.max_x / CHUNK_SIZE) + 1; cx++) {
        for (let cz = Math.floor(footprint.min_z / CHUNK_SIZE) - 1; cz <= Math.floor(footprint.max_z / CHUNK_SIZE) + 1; cz++) {
          const tile = ground.tileOf(cx, cz);
          const [east, south] = [ground.tileOf(cx + 1, cz), ground.tileOf(cx, cz + 1)];
          for (let k = -1; k <= CHUNK_SIZE + 1; k++) {
            for (const past of [-1, 0, 1]) {
              // The border, and the apron either side of it
              expect(heightfieldVertexHeight(tile, CHUNK_SIZE + past, k)).toBe(heightfieldVertexHeight(east, past, k));
              expect(heightfieldVertexHeight(tile, k, CHUNK_SIZE + past)).toBe(heightfieldVertexHeight(south, k, past));
            }
          }
        }
      }
    }
  });

  test("stand on their own ground, their square gravel, their roads dirt, no tree among their houses", () => {
    for (const village of villages.slice(0, 3)) {
      const site = village.village!;
      const elevation = villageElevation(definition, site);
      const footprint = structureFootprint(village);
      const clearing = villageClearing(definition, site);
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
              expect(heightfieldVertexHeight(tile, i, j)).toBe(elevation.heightAt(x - site.centre_x, z - site.centre_z));
              const surface = villageSurfaceAt(definition, site, x, z);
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
            // Beyond what it builds, out to its footprint's edge, the woods come back
            if (!rectContainsCell(clearing, x, z)) continue;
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
