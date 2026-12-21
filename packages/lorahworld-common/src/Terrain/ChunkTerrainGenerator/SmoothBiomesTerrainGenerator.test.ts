import { describe, expect, it } from "bun:test";
import { z } from "zod";
import ChunkCoordinates from "@/ChunkCoordinates";
import MockServerConfig from "@/tests/MockServerConfig";
import { createTerrainDefinitionSchema, type HeightfieldTerrainDefinition } from "@/Terrain";
import {
  heightfieldCellGround,
  heightfieldGridSize,
  heightfieldHasSubmergedGround,
  heightfieldMaxHeight,
  heightfieldVertexHeight,
} from "@/Terrain/heightfield";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getStructureDefinition, structureBlocksInChunk } from "@/Structures";
import type { IGenerateChunkTerrainContext } from "./IChunkTerrainGenerator";
import { DEFAULT_TERRAIN_GENERATOR_ID, resolveTerrainGenerator } from "./registry";
import { hashStringToSeed } from "./noise";
import { SPAWN_PLAZA_CHUNK_RADIUS } from "./hills-terrain-generator";
import {
  BIOMES_TERRAIN_GENERATOR_ID,
  SEA_LEVEL,
  SMOOTH_BIOMES_TERRAIN_GENERATOR_ID,
  SmoothBiomesTerrainGenerator,
  continuousElevationLevel,
  describeSmoothBiomeChunkTile,
  fixedStructuresAround,
  biomeChunkHeightLevel,
  chunkBiome,
  distanceFromSpawnPlaza,
  smoothChunkBiome,
  spawnPlazaHeight,
  STARTING_LAND_FADE,
  STARTING_LAND_RADIUS,
  smoothBiomeStructureGround,
} from "./biomes";
import { planStructuresOverlappingChunk } from "./biomes/structures";
import { unbuiltGroundHeight } from "./biomes/smooth";

const CHUNK_SIZE = 10;
const config = { ...MockServerConfig, chunk_size: CHUNK_SIZE };

function context(seed: number): IGenerateChunkTerrainContext {
  return { config, seed, isTerrainIdTaken: () => false };
}

function generateTile(seed: number, x: number, y: number): HeightfieldTerrainDefinition {
  const terrains = SmoothBiomesTerrainGenerator.generateChunkTerrain(
    new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE }),
    context(seed),
  );
  expect(terrains.length).toBe(1);
  const tile = terrains[0]!;
  if (tile.geometry_type !== "heightfield") {
    throw new Error("Expected a heightfield tile");
  }
  return tile;
}

/** The blocks the structures reaching into a chunk lay in it (the spawn town's, on the plaza). */
function structureBlocksOf(seed: number, x: number, y: number): WorldBlockDefinition[] {
  return planStructuresOverlappingChunk(seed, x, y, CHUNK_SIZE, smoothBiomeStructureGround).flatMap((plan) =>
    structureBlocksInChunk(plan, x, y, CHUNK_SIZE),
  );
}

function generateBlocks(seed: number, x: number, y: number): readonly WorldBlockDefinition[] {
  return SmoothBiomesTerrainGenerator.generateChunkBlocks!(
    new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE }),
    context(seed),
  );
}

const SEED = hashStringToSeed("smooth-biomes-test");

const TOWN = getStructureDefinition("town");
const TOWN_SQUARE_HALF_SIZE: number = TOWN.layout === "village" ? TOWN.village.square_half_size : 0;

describe("SmoothBiomesTerrainGenerator", () => {
  it("is the default generator, with the terraced biome_v1 still registered", () => {
    expect(DEFAULT_TERRAIN_GENERATOR_ID).toBe(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID);
    expect(resolveTerrainGenerator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID)).toBe(
      SmoothBiomesTerrainGenerator,
    );
    expect(resolveTerrainGenerator(BIOMES_TERRAIN_GENERATOR_ID).id).toBe("biome_v1");
  });

  it("lays one well-formed heightfield tile per chunk, valid by the terrain schema", () => {
    const schema = createTerrainDefinitionSchema(z);
    for (let x = -3; x <= 3; x++) {
      for (let y = -3; y <= 3; y++) {
        const tile = generateTile(SEED, x, y);
        expect(schema.safeParse(tile).success).toBe(true);
        expect(tile.width).toBe(CHUNK_SIZE);
        expect(tile.origin[0]).toBe(x * CHUNK_SIZE);
        expect(tile.origin[2]).toBe(y * CHUNK_SIZE);
        expect(tile.heights.length).toBe(heightfieldGridSize(CHUNK_SIZE, CHUNK_SIZE));
        expect(tile.water).toEqual({ level: SEA_LEVEL, frozen: expect.any(Boolean) });
      }
    }
  });

  it("is deterministic in the seed", () => {
    const a = generateTile(SEED, 7, -4);
    const b = generateTile(SEED, 7, -4);
    expect(a.heights).toEqual(b.heights);
    expect(a.id).not.toBe(b.id);
    expect(generateBlocks(SEED, 7, -4)).toEqual(generateBlocks(SEED, 7, -4));
    expect(generateTile(SEED + 1, 7, -4).heights).not.toEqual(a.heights);
  });

  it("meets every neighbour along their shared border, apron included — no seams or steps", () => {
    for (let x = 4; x < 12; x++) {
      for (let y = -6; y < 2; y++) {
        const tile = generateTile(SEED, x, y);
        const east = generateTile(SEED, x + 1, y);
        const south = generateTile(SEED, x, y + 1);
        for (let k = -1; k <= CHUNK_SIZE + 1; k++) {
          // Shared border vertices
          expect(heightfieldVertexHeight(tile, CHUNK_SIZE, k)).toBe(heightfieldVertexHeight(east, 0, k));
          expect(heightfieldVertexHeight(tile, k, CHUNK_SIZE)).toBe(heightfieldVertexHeight(south, k, 0));
          // The apron is the neighbour's own vertices
          expect(heightfieldVertexHeight(tile, CHUNK_SIZE + 1, k)).toBe(heightfieldVertexHeight(east, 1, k));
          expect(heightfieldVertexHeight(east, -1, k)).toBe(heightfieldVertexHeight(tile, CHUNK_SIZE - 1, k));
        }
      }
    }
  });

  it("stands each chunk's centre at its biome_v1 level, so its biome fits its ground", () => {
    for (let x = 20; x < 40; x++) {
      for (let y = 20; y < 40; y++) {
        const level = continuousElevationLevel(SEED, (x + 0.5) * CHUNK_SIZE, (y + 0.5) * CHUNK_SIZE, CHUNK_SIZE);
        const v1 = biomeChunkHeightLevel(SEED, x, y);
        if (v1 < 0) {
          expect(level).toBeLessThan(0);
        } else {
          expect(Math.floor(level + 1e-9)).toBe(v1);
        }
      }
    }
  });

  it("keeps the spawn plaza level, dry ground at a whole block, at the height of the land around it — the spawn town's alone", () => {
    for (const world_id of ["smooth-biomes-test", "hills-a", "waterworld4"]) {
      const seed = hashStringToSeed(world_id);
      const plaza = spawnPlazaHeight(seed, CHUNK_SIZE);
      expect(Number.isInteger(plaza)).toBe(true);
      expect(plaza).toBeGreaterThanOrEqual(0);
      for (let x = -SPAWN_PLAZA_CHUNK_RADIUS; x <= SPAWN_PLAZA_CHUNK_RADIUS; x++) {
        for (let y = -SPAWN_PLAZA_CHUNK_RADIUS; y <= SPAWN_PLAZA_CHUNK_RADIUS; y++) {
          const tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
          for (let j = 0; j <= CHUNK_SIZE; j++) {
            for (let i = 0; i <= CHUNK_SIZE; i++) {
              const world_x = x * CHUNK_SIZE + i;
              const world_z = y * CHUNK_SIZE + j;
              expect(unbuiltGroundHeight(seed, world_x, world_z, CHUNK_SIZE)).toBe(plaza);
              // The town's square keeps to it; towards the plaza's edge its
              // houses may already step off with the land beyond
              const on_square = Math.max(Math.abs(world_x), Math.abs(world_z)) <= TOWN_SQUARE_HALF_SIZE;
              if (on_square) {
                expect(heightfieldVertexHeight(tile, i, j)).toBe(plaza);
              }
            }
          }
          expect(heightfieldHasSubmergedGround(tile)).toBe(false);
          // Nothing grows on it: what stands there is the town's
          expect(generateBlocks(seed, x, y)).toEqual(structureBlocksOf(seed, x, y));
        }
      }
    }
    // In hill country the plaza is a terrace among the hills, not a pit
    expect(spawnPlazaHeight(hashStringToSeed("hills-a"), CHUNK_SIZE)).toBeGreaterThan(3);
  });

  it("rolls the land into hills, gentler in some regions than others", () => {
    const seed = hashStringToSeed("hills-a");
    let hilly = 0;
    let gentle = 0;
    for (let x = -60; x < 60; x += 3) {
      for (let y = -60; y < 60; y += 3) {
        const tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
        const relief = heightfieldMaxHeight(tile) - tile.origin[1];
        if (relief > 4) {
          hilly++;
        } else if (relief < 1.5) {
          gentle++;
        }
      }
    }
    expect(hilly).toBeGreaterThan(100);
    expect(gentle).toBeGreaterThan(100);
  });

  it("starts every world on dry land, however the sea lies around its spawn", () => {
    // Worlds whose spawn would otherwise be in, or ringed by, deep sea
    for (const world_id of ["waterworld0", "waterworld4", "waterworld25", "lorahworld"]) {
      const seed = hashStringToSeed(world_id);
      let checked = 0;
      for (let x = -4; x <= 4; x++) {
        for (let y = -4; y <= 4; y++) {
          const tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
          for (let j = 0; j <= CHUNK_SIZE; j++) {
            for (let i = 0; i <= CHUNK_SIZE; i++) {
              const vx = x * CHUNK_SIZE + i;
              const vz = y * CHUNK_SIZE + j;
              if (distanceFromSpawnPlaza(vx, vz, CHUNK_SIZE) > STARTING_LAND_RADIUS - STARTING_LAND_FADE) {
                continue;
              }
              checked++;
              expect(heightfieldVertexHeight(tile, i, j)).toBeGreaterThan(SEA_LEVEL);
            }
          }
        }
      }
      expect(checked).toBeGreaterThan(3000);
      // ...and the starting lands take inland biomes, not a sea's or a shore's
      for (let x = -2; x <= 2; x++) {
        for (let y = -2; y <= 2; y++) {
          expect(["ocean", "frozen_ocean", "beach", "stony_shore"]).not.toContain(
            smoothChunkBiome(seed, x, y, CHUNK_SIZE),
          );
        }
      }
    }
  });

  it("fills the hollows with water — shallows to wade, depths to drown in, ice in the cold", () => {
    let shallow = 0;
    let deep = 0;
    let frozen = 0;
    // Two worlds known to have seas near their spawns, the one cold
    for (const seed of [12345, 777]) {
      for (let x = -30; x < 30; x += 2) {
        for (let y = -30; y < 30; y += 2) {
          const tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
          if (!heightfieldHasSubmergedGround(tile)) {
            continue;
          }
          if (tile.water!.frozen) {
            frozen++;
            continue;
          }
          for (let j = 0; j < CHUNK_SIZE; j++) {
            for (let i = 0; i < CHUNK_SIZE; i++) {
              const depth = SEA_LEVEL - heightfieldCellGround(tile, i, j).min;
              if (depth > 0 && depth < 0.8) {
                shallow++;
              } else if (depth > 2.5) {
                deep++;
              }
            }
          }
        }
      }
    }
    expect(shallow).toBeGreaterThan(100);
    expect(deep).toBeGreaterThan(100);
    expect(frozen).toBeGreaterThan(0);
  });

  it("rests everything it grows on the ground: nothing floats and nothing grows under water", () => {
    let blocks_seen = 0;
    for (let x = -14; x < 14; x++) {
      for (let y = -14; y < 14; y++) {
        const tile = generateTile(SEED, x, y);
        const blocks = generateBlocks(SEED, x, y);
        const cells = new Set(blocks.map((block) => blockCellKey(...block.position)));
        // Buildings stand on their own floors (eaves, sails and balconies overhang them)
        const built = new Set(structureBlocksOf(SEED, x, y).map((block) => blockCellKey(...block.position)));
        for (const block of blocks) {
          if (built.has(blockCellKey(...block.position))) {
            continue;
          }
          const [bx, by, bz] = block.position;
          if (cells.has(blockCellKey(bx, by - 1, bz))) {
            continue; // stacked on another block
          }
          const i = bx - tile.origin[0];
          const j = bz - tile.origin[2];
          if (i < 0 || j < 0 || i >= CHUNK_SIZE || j >= CHUNK_SIZE) {
            continue; // a castle's share laid from a neighbour's plan
          }
          const ground = heightfieldCellGround(tile, i, j);
          if (
            block.block_type.endsWith("LEAVES") ||
            block.block_type === "BEE_HIVE" ||
            block.block_type === "CACTUS"
          ) {
            // A canopy (or a saguaro's arm, turned out over the ground by
            // design) hangs over the ground — on a hillside it may brush the
            // slope, but it is never buried in it
            expect(by + 1).toBeGreaterThan(ground.min);
            continue;
          }
          blocks_seen++;
          // Its bottom is at or below the ground everywhere under it...
          expect(by).toBeLessThanOrEqual(ground.min + 1e-6);
          // ...and it is not buried under the ground
          expect(by + 1).toBeGreaterThan(ground.min);
          expect(ground.min).toBeGreaterThanOrEqual(SEA_LEVEL);
        }
      }
    }
    expect(blocks_seen).toBeGreaterThan(500);
  });

  it("lays the hills flat under every castle, so its plinth covers the ground it stands on", () => {
    let castles = 0;
    for (const world_id of ["lorahworld", "hills-a", "hills-b"]) {
      const seed = hashStringToSeed(world_id);
      for (let x = -60; x < 60; x++) {
        for (let y = -60; y < 60; y++) {
          for (const plan of SmoothBiomesTerrainGenerator.planChunkStructures!(
            new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK_SIZE }),
            context(seed),
          )) {
            if (!plan.site) {
              continue;
            }
            castles++;
            const { site } = plan;
            for (let vx = site.min_x; vx <= site.min_x + site.size_x; vx++) {
              for (let vz = site.min_z; vz <= site.min_z + site.size_z; vz++) {
                const tile = describeSmoothBiomeChunkTile(
                  seed,
                  Math.floor(Math.min(vx, site.min_x + site.size_x - 1) / CHUNK_SIZE),
                  Math.floor(Math.min(vz, site.min_z + site.size_z - 1) / CHUNK_SIZE),
                  CHUNK_SIZE,
                );
                const height = heightfieldVertexHeight(tile, vx - tile.origin[0], vz - tile.origin[2]);
                // Never above the castle's floor, never below its foundations
                expect(height).toBeLessThan(site.floor_y + 1);
                expect(height).toBeGreaterThanOrEqual(Math.min(...site.ground.cell_y) - 1e-6);
              }
            }
          }
        }
      }
    }
    expect(castles).toBeGreaterThan(2);
  });

  it("levels the whole clearing of every camp and totem to the block it stands on", () => {
    let structures = 0;
    for (let x = -60; x < 60 && structures < 4; x += 3) {
      for (let y = -60; y < 60 && structures < 4; y += 3) {
        for (const plan of fixedStructuresAround(SEED, x, y, CHUNK_SIZE)) {
          const [ax, ay, az] = plan.anchor;
          const chunk_x = Math.floor(ax / CHUNK_SIZE);
          const chunk_y = Math.floor(az / CHUNK_SIZE);
          if (chunk_x !== x || chunk_y !== y) {
            continue;
          }
          structures++;
          const tile = describeSmoothBiomeChunkTile(SEED, chunk_x, chunk_y, CHUNK_SIZE);
          const radius = getStructureDefinition(plan.structure_id).layout === "fixed"
            ? (getStructureDefinition(plan.structure_id) as { clear_radius: number }).clear_radius
            : 0;
          for (let vx = ax - radius; vx <= ax + radius + 1; vx++) {
            for (let vz = az - radius; vz <= az + radius + 1; vz++) {
              expect(heightfieldVertexHeight(tile, vx - tile.origin[0], vz - tile.origin[2])).toBe(ay);
            }
          }
          expect(ay).toBeGreaterThanOrEqual(0);
          expect(chunkBiome(SEED, chunk_x, chunk_y)).not.toBe("ocean");
        }
      }
    }
    expect(structures).toBeGreaterThan(0);
  });
});
