import { describe, it, expect } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import {
  createTerrainDefinitionSchema,
  isSurfaceTerrainDefinition,
  type CliffTerrainDefinition,
  type TerrainDefinition,
} from "@/Terrain";
import {
  TERRAIN_HEIGHT_STEP,
  terrainSurfaceHeightAt,
} from "@/Terrain/TerrainGeometry";
import { createWorldBlockDefinitionSchema } from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { FLOWER_BLOCK_TYPES, isFlowerBlockType } from "@/Blocks/flower-block-types";
import { BIOME_FLOWER_PATCHES } from "./biomes/flower-patches";
import { hashStringToSeed } from "./noise";
import BiomesTerrainGenerator, {
  BIOMES_TERRAIN_GENERATOR_ID,
  BIOME_IDS,
  BIOME_DEFINITIONS,
  biomeChunkHeightLevel,
  chunkSpookinessBand,
  biomeSurfaceTerrainType,
  biomeTopsoilTerrainType,
  chunkBiome,
  chunkClimateBand,
  chunkMoisture,
  chunkTemperature,
  isAutumnalTemperature,
  moistureBandForMoisture,
  describeBiomeChunkSurface,
  planChunkTrees,
  getTreeKindDefinition,
  getTreeVariant,
  listTreeVariants,
  treeBlocks,
  treeCells,
  TREE_KINDS,
  planChunkBoulders,
  boulderBlocks,
  boulderCells,
  BIOME_BOULDER_ROLLS,
  BOULDER_KINDS,
  BOULDER_KIND_DEFINITIONS,
  planChunkDecorations,
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
  OCEAN_HEIGHT_LEVEL,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
} from "./biomes-terrain-generator";
import {
  isSpawnPlazaChunk,
  SPAWN_PLAZA_CHUNK_RADIUS,
} from "./hills-terrain-generator";
import type { IGenerateChunkTerrainContext } from "./IChunkTerrainGenerator";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import { planStructuresOverlappingChunk } from "./biomes/structures";
import { isCellInAnyStructureClearing, structureBlocksInChunk } from "@/Structures";

const terrainDefinitionSchema = createTerrainDefinitionSchema(z);
const blockDefinitionSchema = createWorldBlockDefinitionSchema(z);

const world_id = "example" as const;
const SEED = hashStringToSeed(world_id);
const CHUNK_SIZE = MockServerConfig.chunk_size;
/** Every biome (and every tree kind) appears within this many chunks of spawn. */
const EVERY_BIOME_CHUNK_RADIUS = 100;

function makeContext(): IGenerateChunkTerrainContext {
  return {
    config: MockServerConfig,
    seed: SEED,
    isTerrainIdTaken: () => false,
  };
}

function generate(chunk_x: number, chunk_y: number): TerrainDefinition[] {
  return BiomesTerrainGenerator.generateChunkTerrain(
    new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: CHUNK_SIZE }),
    makeContext(),
  );
}

function generateBlocks(
  chunk_x: number,
  chunk_y: number,
): WorldBlockDefinition[] {
  return BiomesTerrainGenerator.generateChunkBlocks!(
    new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: CHUNK_SIZE }),
    makeContext(),
  );
}

function stripIds(terrains: readonly TerrainDefinition[]) {
  return terrains.map(({ id: _id, ...rest }) => rest);
}

/** Interpolated [base, top] of a cliff face at a point along its segment */
function cliffGapAtPoint(
  cliff: CliffTerrainDefinition,
  x: number,
  z: number,
): [base: number, top: number] | null {
  const [ox, base_start, oz] = cliff.origin;
  const along_x = cliff.width > 0;
  const span = along_x ? cliff.width : cliff.length;
  if (along_x ? Math.abs(z - oz) > 1e-9 : Math.abs(x - ox) > 1e-9) {
    return null;
  }
  const offset = along_x ? x - ox : z - oz;
  if (offset < -1e-9 || offset > span + 1e-9) {
    return null;
  }
  const t = span > 0 ? offset / span : 0;
  const base = base_start + (cliff.base_end - base_start) * t;
  const top = cliff.top_start + (cliff.top_end - cliff.top_start) * t;
  return [base, top];
}

describe("BiomesTerrainGenerator", () => {
  it("has the expected id", () => {
    expect(BiomesTerrainGenerator.id).toBe(BIOMES_TERRAIN_GENERATOR_ID);
  });

  it("is deterministic for a given seed and chunk (terrain and blocks)", () => {
    expect(stripIds(generate(7, -3))).toEqual(stripIds(generate(7, -3)));
    expect(stripIds(generate(-12, 9))).toEqual(stripIds(generate(-12, 9)));
    expect(generateBlocks(7, -3)).toEqual(generateBlocks(7, -3));
    expect(generateBlocks(-12, 9)).toEqual(generateBlocks(-12, 9));
  });

  it("forces flat grass plains at level 0 around the spawn, with no trees — nothing but the spawn town", () => {
    for (let x = -SPAWN_PLAZA_CHUNK_RADIUS; x <= SPAWN_PLAZA_CHUNK_RADIUS; x++) {
      for (
        let y = -SPAWN_PLAZA_CHUNK_RADIUS;
        y <= SPAWN_PLAZA_CHUNK_RADIUS;
        y++
      ) {
        const surface = describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE);
        expect(surface.geometry_type).toBe("flat");
        expect(surface.terrain_type).toBe("GRASS");
        expect(surface.origin[1]).toBe(0);
        expect(generateBlocks(x, y)).toEqual(
          planStructuresOverlappingChunk(SEED, x, y, CHUNK_SIZE).flatMap((plan) => {
            expect(plan.structure_id).toBe("town");
            return structureBlocksInChunk(plan, x, y, CHUNK_SIZE);
          }),
        );
      }
    }
  });

  it("produces every biome somewhere in the world", () => {
    // Biome regions span tens of chunks, so the whole set needs a wide
    // window; the wiki promises every biome within a hundred chunks.
    const seen = new Set<string>();
    const R = EVERY_BIOME_CHUNK_RADIUS;
    for (let x = -R; x <= R && seen.size < BIOME_IDS.length; x++) {
      for (let y = -R; y <= R && seen.size < BIOME_IDS.length; y++) {
        seen.add(chunkBiome(SEED, x, y));
      }
    }
    expect([...seen].sort()).toEqual([...BIOME_IDS].sort());
  });

  it("matches surface materials to biomes and climates", () => {
    for (let x = -30; x <= 30; x++) {
      for (let y = -30; y <= 30; y++) {
        if (isSpawnPlazaChunk(x, y)) {
          continue; // forced plains whatever the climate (tested above)
        }
        const biome = chunkBiome(SEED, x, y);
        const definition = BIOME_DEFINITIONS[biome];
        const climate = chunkClimateBand(SEED, x, y);
        const level = biomeChunkHeightLevel(SEED, x, y);
        const surface = describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE);
        expect(surface.terrain_type).toBe(biomeSurfaceTerrainType(biome));
        if (definition.is_water) {
          expect(surface.geometry_type).toBe("flat");
          expect(surface.origin[1]).toBe(
            OCEAN_HEIGHT_LEVEL * TERRAIN_HEIGHT_STEP,
          );
          expect(biome).toBe(climate === "cold" ? "frozen_ocean" : "ocean");
        } else {
          expect(level).toBeGreaterThanOrEqual(0);
        }
        if (biome === "mountains" || biome === "snowy_mountains") {
          expect(level).toBeGreaterThanOrEqual(MOUNTAINS_MIN_HEIGHT_LEVEL);
          expect(biome).toBe(
            climate === "cold" ? "snowy_mountains" : "mountains",
          );
        } else if (!definition.is_water) {
          expect(level).toBeLessThan(MOUNTAINS_MIN_HEIGHT_LEVEL);
        }
        if (biome === "beach") {
          expect(surface.terrain_type).toBe("SAND");
          expect(climate).not.toBe("cold");
        }
        if (biome === "stony_shore") {
          expect(surface.terrain_type).toBe("GRAVEL");
          expect(climate).toBe("cold");
        }
        const spookiness = chunkSpookinessBand(SEED, x, y);
        if (biome === "cherry_grove") {
          expect(climate).toBe("temperate");
          expect(spookiness).toBe("serene");
          expect(surface.terrain_type).toBe("GRASS");
        }
        if (biome === "dead_forest") {
          expect(climate).toBe("temperate");
          expect(spookiness).toBe("spooky");
          expect(surface.terrain_type).toBe("DIRT");
        }
        if (biome === "plains" || biome === "forest") {
          // Serene land blossoms and spooky land withers; only ordinary
          // land keeps the everyday temperate biomes
          expect(spookiness).toBe("ordinary");
        }
        if (biome === "desert" && climate === "temperate") {
          expect(spookiness).not.toBe("spooky");
        }
        // The mild fringe of the cold climate turns autumnal where it is
        // not dry, and only there
        const autumnal =
          isAutumnalTemperature(chunkTemperature(SEED, x, y)) &&
          moistureBandForMoisture(chunkMoisture(SEED, x, y)) !== "dry";
        if (biome === "autumn_forest") {
          expect(climate).toBe("cold");
          expect(autumnal).toBe(true);
          expect(surface.terrain_type).toBe("AUTUMN_GRASS");
        }
        if (biome === "tundra" || biome === "taiga") {
          expect(autumnal).toBe(false);
        }
        // The cold biomes are the snowy / icy / gravelly ones and vice
        // versa — bar the autumn forests on the cold climate's mild fringe
        const cold_surface = ["SNOW", "ICE", "GRAVEL"].includes(
          surface.terrain_type,
        );
        expect(cold_surface).toBe(climate === "cold" && biome !== "autumn_forest");
        if (climate === "hot") {
          expect(["desert", "savanna", "jungle", "beach", "mountains", "ocean"]).toContain(biome);
        }
      }
    }
  });

  it("generates schema-valid terrain with exactly one walkable surface per chunk", () => {
    for (let x = -10; x <= 10; x += 2) {
      for (let y = -10; y <= 10; y += 2) {
        const terrains = generate(x, y);
        const surfaces = terrains.filter(isSurfaceTerrainDefinition);
        expect(surfaces).toHaveLength(1);
        for (const terrain of terrains) {
          const parsed = terrainDefinitionSchema.safeParse(terrain);
          if (!parsed.success) {
            throw new Error(
              `Generated invalid terrain definition: ${JSON.stringify(terrain)}: ${parsed.error}`,
            );
          }
        }
      }
    }
  });

  it("seals every vertical border gap with layered faces owned by the higher chunk", () => {
    const RANGE = 8;
    const sampleOffsets = [0.1, 0.3, 0.5, 0.7, 0.9];

    const generated = new Map<string, TerrainDefinition[]>();
    const terrainsFor = (x: number, y: number): TerrainDefinition[] => {
      const key = `${x},${y}`;
      let terrains = generated.get(key);
      if (!terrains) {
        terrains = generate(x, y);
        generated.set(key, terrains);
      }
      return terrains;
    };

    let gapsChecked = 0;
    let layeredGapsSeen = 0;
    for (let x = -RANGE; x <= RANGE; x++) {
      for (let y = -RANGE; y <= RANGE; y++) {
        const here = describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE);
        const borders = [
          {
            neighbour: describeBiomeChunkSurface(SEED, x + 1, y, CHUNK_SIZE),
            neighbourChunk: [x + 1, y] as const,
            pointAt: (t: number): [number, number] => [
              (x + 1) * CHUNK_SIZE,
              (y + t) * CHUNK_SIZE,
            ],
          },
          {
            neighbour: describeBiomeChunkSurface(SEED, x, y + 1, CHUNK_SIZE),
            neighbourChunk: [x, y + 1] as const,
            pointAt: (t: number): [number, number] => [
              (x + t) * CHUNK_SIZE,
              (y + 1) * CHUNK_SIZE,
            ],
          },
        ];

        for (const border of borders) {
          for (const t of sampleOffsets) {
            const [px, pz] = border.pointAt(t);
            const hereHeight = terrainSurfaceHeightAt(here, px, pz)!;
            const neighbourHeight = terrainSurfaceHeightAt(
              border.neighbour,
              px,
              pz,
            )!;
            const low = Math.min(hereHeight, neighbourHeight);
            const high = Math.max(hereHeight, neighbourHeight);
            if (high - low < 0.01) continue;

            gapsChecked++;
            const ownFaces = (terrains: TerrainDefinition[]) =>
              terrains
                .filter(
                  (terrain): terrain is CliffTerrainDefinition =>
                    terrain.geometry_type === "cliff",
                )
                .map((face) => cliffGapAtPoint(face, px, pz))
                .filter(
                  (gap): gap is [number, number] =>
                    gap !== null && gap[1] - gap[0] > 0.001,
                );
            const hereFaces = ownFaces(terrainsFor(x, y));
            const neighbourFaces = ownFaces(
              terrainsFor(...border.neighbourChunk),
            );
            // Exactly one side (the higher chunk) owns the sealing faces
            expect(hereFaces.length > 0).not.toBe(neighbourFaces.length > 0);
            const intervals = [...hereFaces, ...neighbourFaces].sort(
              (a, b) => a[0] - b[0],
            );
            if (intervals.length > 1) layeredGapsSeen++;
            // The union of the layer faces covers [low, high] without holes
            expect(intervals[0]![0]).toBeLessThanOrEqual(low + 1e-6);
            let covered = intervals[0]![1];
            for (const [base, top] of intervals.slice(1)) {
              expect(base).toBeLessThanOrEqual(covered + 1e-6);
              covered = Math.max(covered, top);
            }
            expect(covered).toBeGreaterThanOrEqual(high - 1e-6);
          }
        }
      }
    }
    expect(gapsChecked).toBeGreaterThan(0);
    // Gaps deeper than one height level must actually split into layers
    expect(layeredGapsSeen).toBeGreaterThan(0);
  });

  it("shows the biome's topsoil band above stone on deep cliff faces", () => {
    let deepFacesChecked = 0;
    for (let x = -10; x <= 10 && deepFacesChecked < 10; x++) {
      for (let y = -10; y <= 10 && deepFacesChecked < 10; y++) {
        const terrains = generate(x, y);
        const cliffs = terrains.filter(
          (terrain): terrain is CliffTerrainDefinition =>
            terrain.geometry_type === "cliff",
        );
        if (cliffs.length < 2) continue;
        const biome = chunkBiome(SEED, x, y);
        const topsoil = biomeTopsoilTerrainType(biome);
        // Faces come in adjacent (topsoil, stone) pairs along one border;
        // every stone face must sit beneath a topsoil face.
        const stoneFaces = cliffs.filter((c) => c.terrain_type === "STONE");
        const topsoilFaces = cliffs.filter(
          (c) => c.terrain_type === topsoil,
        );
        if (topsoil !== "STONE" && stoneFaces.length > 0) {
          deepFacesChecked++;
          expect(topsoilFaces.length).toBeGreaterThan(0);
          for (const stone of stoneFaces) {
            const cap = topsoilFaces.find(
              (face) =>
                Math.abs(face.origin[1] - stone.top_start) < 1e-6 &&
                Math.abs(face.base_end - stone.top_end) < 1e-6,
            );
            expect(cap).toBeDefined();
          }
        }
      }
    }
    expect(deepFacesChecked).toBeGreaterThan(0);
  });

  it("grows each biome's trees: schema-valid blocks inside the chunk, rooted on the surface", () => {
    const biomesWithTrees = new Set<string>();
    for (let x = -40; x <= 40; x++) {
      for (let y = -40; y <= 40; y++) {
        const plans = planChunkTrees(SEED, x, y, CHUNK_SIZE);
        if (plans.length === 0) continue;

        const surface = describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE);
        expect(surface.geometry_type).toBe("flat");
        const biome = chunkBiome(SEED, x, y);
        const trees = BIOME_DEFINITIONS[biome].trees;
        expect(trees).not.toBeNull();
        biomesWithTrees.add(biome);

        const level = biomeChunkHeightLevel(SEED, x, y);
        const surface_y = level * TERRAIN_HEIGHT_STEP;
        const min_x = x * CHUNK_SIZE;
        const min_z = y * CHUNK_SIZE;
        const structures = planStructuresOverlappingChunk(SEED, x, y, CHUNK_SIZE);
        const generated = new Map(
          generateBlocks(x, y).map((block) => [block.position.join(","), block]),
        );
        const woodColumns = new Set<string>();
        for (const plan of plans) {
          // One of the biome's kinds, and one of that kind's variants
          expect(trees!.kinds.map((entry) => entry.kind)).toContain(plan.kind);
          const [min_height, max_height] = getTreeVariant(plan.kind, plan.variant).trunk_height;
          expect(plan.trunk_height).toBeGreaterThanOrEqual(min_height);
          expect(plan.trunk_height).toBeLessThanOrEqual(max_height);
          expect(plan.base_y).toBe(surface_y);
          const { trunk_block, canopy_block } = getTreeKindDefinition(plan.kind);
          const blocks = treeBlocks(plan);
          for (const block of blocks) {
            expect(blockDefinitionSchema.safeParse(block).success).toBe(true);
            const [bx, by, bz] = block.position;
            // Entirely inside the generating chunk
            expect(bx).toBeGreaterThanOrEqual(min_x);
            expect(bx).toBeLessThan(min_x + CHUNK_SIZE);
            expect(bz).toBeGreaterThanOrEqual(min_z);
            expect(bz).toBeLessThan(min_z + CHUNK_SIZE);
            expect(by).toBeGreaterThanOrEqual(surface_y);
            expect([trunk_block, canopy_block]).toContain(block.block_type);
            if (block.block_type === trunk_block) {
              // No two trees share a column of wood
              const column = `${bx},${bz}`;
              expect(woodColumns.has(column)).toBe(false);
            }
          }
          for (const block of blocks) {
            if (block.block_type === trunk_block) {
              woodColumns.add(`${block.position[0]},${block.position[2]}`);
            }
          }
          const inClearing = blocks.some(
            ({ position: [bx, by, bz] }) =>
              by === surface_y && isCellInAnyStructureClearing(structures, bx, bz),
          );
          if (inClearing) continue; // the structure keeps its clearing
          // The generated trunk stands whole from the surface up: rooted,
          // not floating
          for (let dy = 0; dy < plan.trunk_height; dy++) {
            const cell = [plan.trunk_x, surface_y + dy, plan.trunk_z].join(",");
            expect(generated.get(cell)?.block_type).toBe(trunk_block);
          }
        }
      }
    }
    // Every wooded biome grows its trees somewhere in the world, and every
    // kind and variant of tree grows somewhere (planned, cheaply, over the
    // wide window the biomes need)
    const kinds = new Set<string>();
    const variants = new Set<string>();
    const R = EVERY_BIOME_CHUNK_RADIUS;
    for (let x = -R; x <= R; x++) {
      for (let y = -R; y <= R; y++) {
        const plans = planChunkTrees(SEED, x, y, CHUNK_SIZE);
        if (plans.length > 0) {
          biomesWithTrees.add(chunkBiome(SEED, x, y));
        }
        for (const plan of plans) {
          kinds.add(plan.kind);
          variants.add(plan.variant);
        }
      }
    }
    for (const biome of BIOME_IDS) {
      if (BIOME_DEFINITIONS[biome].trees) {
        expect(biomesWithTrees.has(biome)).toBe(true);
      }
    }
    expect([...kinds].sort()).toEqual([...TREE_KINDS].sort());
    expect([...variants].sort()).toEqual(
      listTreeVariants().map(({ variant }) => variant.id).sort(),
    );
  });

  it("lays each biome's boulders on flat land: solid, stacked from the ground, clear of the trees", () => {
    const seenKinds = new Set<string>();
    for (let x = -40; x <= 40; x++) {
      for (let y = -40; y <= 40; y++) {
        const plans = planChunkBoulders(SEED, x, y, CHUNK_SIZE);
        if (plans.length === 0) continue;
        const biome = chunkBiome(SEED, x, y);
        const roll = BIOME_BOULDER_ROLLS[biome];
        expect(roll).not.toBeNull();
        expect(plans.length).toBeLessThanOrEqual(roll!.count[1]);
        const surface = describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE);
        expect(surface.geometry_type).toBe("flat");
        const surface_y = biomeChunkHeightLevel(SEED, x, y) * TERRAIN_HEIGHT_STEP;
        const min_x = x * CHUNK_SIZE;
        const min_z = y * CHUNK_SIZE;
        const treeCellKeys = new Set(
          planChunkTrees(SEED, x, y, CHUNK_SIZE).flatMap((plan) =>
            treeBlocks(plan).map((block) => block.position.join(",")),
          ),
        );
        const structures = planStructuresOverlappingChunk(SEED, x, y, CHUNK_SIZE);
        const generated = new Map(
          generateBlocks(x, y).map((block) => [block.position.join(","), block]),
        );
        const boulderCellKeys = new Set<string>();
        for (const plan of plans) {
          expect(plan.kind).toBe(roll!.kind);
          seenKinds.add(plan.kind);
          const { body_block, accent } = BOULDER_KIND_DEFINITIONS[plan.kind];
          const blocks = boulderBlocks(plan);
          const keys = new Set(blocks.map((block) => block.position.join(",")));
          expect(blocks.length).toBeGreaterThanOrEqual(2);
          const inClearing = blocks.some(({ position: [bx, , bz] }) =>
            isCellInAnyStructureClearing(structures, bx, bz),
          );
          for (const block of blocks) {
            const [bx, by, bz] = block.position;
            expect(bx).toBeGreaterThanOrEqual(min_x);
            expect(bx).toBeLessThan(min_x + CHUNK_SIZE);
            expect(bz).toBeGreaterThanOrEqual(min_z);
            expect(bz).toBeLessThan(min_z + CHUNK_SIZE);
            expect(by).toBeGreaterThanOrEqual(surface_y);
            expect([body_block, accent?.block]).toContain(block.block_type);
            expect(getBlockTypeDefinition(block.block_type).solid).toBe(true);
            // Stacked from the ground: nothing hangs over open air
            if (by > surface_y) {
              expect(keys.has([bx, by - 1, bz].join(","))).toBe(true);
            }
            // Clear of the trees and the chunk's other boulders
            const key = block.position.join(",");
            expect(treeCellKeys.has(key)).toBe(false);
            expect(boulderCellKeys.has(key)).toBe(false);
            if (!inClearing) {
              expect(generated.get(key)?.block_type).toBe(block.block_type);
            }
          }
          for (const key of keys) boulderCellKeys.add(key);
        }
      }
    }
    expect([...seenKinds].sort()).toEqual([...BOULDER_KINDS].sort());
    // Water lays none, and the spawn plaza stays clean
    expect(BIOME_BOULDER_ROLLS.ocean).toBeNull();
    expect(planChunkBoulders(SEED, 0, 0, CHUNK_SIZE)).toHaveLength(0);
  });

  it("grows grass, flowers, stones and bushes over flat land chunks per biome, inside the chunk and on the surface", () => {
    const seenKinds = new Set<string>();
    const seenBiomes = new Set<string>();
    for (let x = -40; x <= 40; x++) {
      for (let y = -40; y <= 40; y++) {
        const plans = planChunkDecorations(SEED, x, y, CHUNK_SIZE);
        const biome = chunkBiome(SEED, x, y);
        const surface = describeBiomeChunkSurface(SEED, x, y, CHUNK_SIZE);
        if (surface.geometry_type !== "flat" || BIOME_DEFINITIONS[biome].is_water) {
          expect(plans).toHaveLength(0);
          continue;
        }
        const level = biomeChunkHeightLevel(SEED, x, y);
        const surface_y = level * TERRAIN_HEIGHT_STEP;
        const min_x = x * CHUNK_SIZE;
        const min_z = y * CHUNK_SIZE;
        const counts: Record<string, number> = {};
        const cells = new Set<string>();
        for (const plan of plans) {
          seenKinds.add(plan.block_type);
          counts[plan.block_type] = (counts[plan.block_type] ?? 0) + 1;
          const [bx, by, bz] = plan.cell;
          expect(bx).toBeGreaterThanOrEqual(min_x);
          expect(bx).toBeLessThan(min_x + CHUNK_SIZE);
          expect(bz).toBeGreaterThanOrEqual(min_z);
          expect(bz).toBeLessThan(min_z + CHUNK_SIZE);
          expect(by).toBe(surface_y); // resting on the ground, not floating
          const key = `${bx},${bz}`;
          expect(cells.has(key)).toBe(false); // one decoration per cell
          cells.add(key);
        }
        if (plans.length > 0) seenBiomes.add(biome);
        // Never more than the biome's roll allows (collisions may yield fewer)
        for (const kind of DECORATION_ORDER) {
          expect(counts[kind] ?? 0).toBeLessThanOrEqual(
            BIOME_DECORATION_COUNTS[biome][kind][1],
          );
        }
        // ...and only the biome's own flowers, no more than its patches hold
        const flowers = plans.filter((plan) => isFlowerBlockType(plan.block_type));
        const flower_patches = BIOME_FLOWER_PATCHES[biome];
        if (!flower_patches) {
          expect(flowers).toHaveLength(0);
        } else {
          expect(flowers.length).toBeLessThanOrEqual(
            flower_patches.patches[1] * flower_patches.size[1],
          );
          const species = new Set(flower_patches.flowers.map((flower) => flower.block_type));
          for (const flower of flowers) {
            expect(species.has(flower.block_type as never)).toBe(true);
          }
        }
        // Decorations never share a cell with a tree's trunk, stems or
        // roots, or with a boulder
        for (const tree of planChunkTrees(SEED, x, y, CHUNK_SIZE)) {
          for (const { dx, dy, dz } of treeCells(tree)) {
            if (dy === 0) {
              expect(cells.has(`${tree.trunk_x + dx},${tree.trunk_z + dz}`)).toBe(false);
            }
          }
        }
        for (const boulder of planChunkBoulders(SEED, x, y, CHUNK_SIZE)) {
          for (const { dx, dy, dz } of boulderCells(boulder)) {
            if (dy === 0) {
              expect(cells.has(`${boulder.center_x + dx},${boulder.center_z + dz}`)).toBe(false);
            }
          }
        }
        // ...and the generated chunk carries every planned decoration
        // (except those a structure's clearing keeps bare)
        const generated = generateBlocks(x, y);
        const structures = planStructuresOverlappingChunk(SEED, x, y, CHUNK_SIZE);
        for (const plan of plans) {
          if (isCellInAnyStructureClearing(structures, plan.cell[0], plan.cell[2])) {
            continue;
          }
          expect(
            generated.some(
              (block) =>
                block.block_type === plan.block_type &&
                block.position[0] === plan.cell[0] &&
                block.position[1] === plan.cell[1] &&
                block.position[2] === plan.cell[2],
            ),
          ).toBe(true);
          expect(getBlockTypeDefinition(plan.block_type).solid).toBe(false);
          expect(getBlockTypeDefinition(plan.block_type).shape).not.toBe("cube");
        }
      }
    }
    // Every scattered kind some biome rolls shows up somewhere in the
    // sample, and nothing but decorations and flowers grows (every flower
    // turning up somewhere is checked further afield, below)
    for (const kind of DECORATION_ORDER) {
      expect(seenKinds.has(kind)).toBe(true);
    }
    for (const kind of seenKinds) {
      expect([...DECORATION_ORDER, ...FLOWER_BLOCK_TYPES]).toContain(kind as never);
    }
    // Berry bushes (the first food) only ever grow where plain bushes do,
    // and rarer than them
    for (const biome of Object.keys(BIOME_DECORATION_COUNTS) as (keyof typeof BIOME_DECORATION_COUNTS)[]) {
      const counts = BIOME_DECORATION_COUNTS[biome];
      if (counts.BUSH[1] === 0) {
        expect(counts.BERRY_BUSH[1]).toBe(0);
      } else {
        expect(counts.BERRY_BUSH[1]).toBeLessThanOrEqual(counts.BUSH[1]);
        expect(counts.BERRY_BUSH[1]).toBeGreaterThan(0);
      }
    }
    expect(seenBiomes.has("plains")).toBe(true);
    expect(seenBiomes.has("mountains")).toBe(true);
    expect(seenBiomes.has("tundra")).toBe(true);
    // The spawn plaza stays clean
    expect(planChunkDecorations(SEED, 0, 0, CHUNK_SIZE)).toHaveLength(0);
  });

  it(`grows every flower somewhere within ${EVERY_BIOME_CHUNK_RADIUS} chunks of spawn`, () => {
    const missing = new Set<string>(FLOWER_BLOCK_TYPES);
    for (let ring = 1; ring <= EVERY_BIOME_CHUNK_RADIUS && missing.size > 0; ring++) {
      for (let x = -ring; x <= ring && missing.size > 0; x++) {
        for (let y = -ring; y <= ring; y++) {
          if (Math.max(Math.abs(x), Math.abs(y)) !== ring) continue;
          for (const plan of planChunkDecorations(SEED, x, y, CHUNK_SIZE)) {
            missing.delete(plan.block_type);
          }
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  it("keeps tree canopies (leaves) non-solid so players can walk beneath them", () => {
    const plan = planChunkTrees(SEED, 0, 0, CHUNK_SIZE);
    // Regardless of whether the spawn chunk grows trees, the block registry
    // invariant is what matters for walkability:
    expect(getBlockTypeDefinition("LEAVES").solid).toBe(false);
    expect(getBlockTypeDefinition("WOOD_LOG").solid).toBe(true);
    expect(plan).toHaveLength(0); // spawn plaza never grows trees
  });
});
