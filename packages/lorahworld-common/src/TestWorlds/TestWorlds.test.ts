import { describe, expect, test } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import {
  createWorldIdSchema,
  createWorldNameSchema,
  isValidMobDespawningSetting,
  isValidMobSpawningSetting,
} from "@/WorldDefinition";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import {
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
  resolveTerrainGenerator,
} from "@/Terrain/ChunkTerrainGenerator";
import TerrainMap from "@/Terrain/TerrainMap";
import ChunkCoordinates from "@/ChunkCoordinates";
import type {
  CliffTerrainDefinition,
  TerrainDefinition,
} from "@/Terrain";
import {
  createEmptyWorldBlockData,
  createWorldGroundHeightSampler,
  blockCellChunkId,
  type IWorldBlockData,
} from "@/Blocks";
import {
  listTestWorlds,
  isTestWorldId,
  resolveTestWorld,
  BridgeTestWorld,
  BRIDGE_TEST_WORLD_ID,
  BRIDGE_TEST_WORLD_TRENCH_CHUNK_X,
  BRIDGE_TEST_WORLD_BRIDGE_CHUNK_Y,
  bridgeTestWorldLayout,
  FlatTestWorld,
  FLAT_TEST_WORLD_ID,
  FLAT_TEST_WORLD_GROUND_Y,
  ParkourTestWorld,
  PARKOUR_TEST_WORLD_ID,
  listParkourStations,
  parkourStationBlocks,
  FarmTestWorld,
  FARM_TEST_WORLD_ID,
  farmTestWorldLayout,
  listFarmTestWorldBlocks,
  LakeTestWorld,
  LAKE_TEST_WORLD_ID,
  LAKE_TEST_WORLD_WATER_LEVEL,
  lakeTestWorldLayout,
  listLakeTestWorldBlocks,
} from "./index";
import { createWorldCollision } from "@/Blocks/block-collision";
import { SWIM_FLOAT_SUBMERSION } from "@/physics/water/swimming";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { BEE_HIVE_FLOWER_RADIUS } from "@/Farming/farm-blocks/bee-hive";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks";

const config = MockServerConfig;
const chunk_size = config.chunk_size;

const worldIdSchema = createWorldIdSchema(z);
const worldNameSchema = createWorldNameSchema(z);
const generatorIdSchema = createTerrainGeneratorIdSchema(z);

/** Generate a square of chunks through a TerrainMap, like the server does. */
function generateTestWorldArea(
  world: typeof BridgeTestWorld,
  chunkRange: { min: [number, number]; max: [number, number] },
): { terrains: TerrainDefinition[]; blocks: IWorldBlockData } {
  const blocks = createEmptyWorldBlockData();
  const map = new TerrainMap(
    world.world_id,
    { terrains: {}, chunks: {} },
    config,
    { generator: world.terrain_generator, blocks },
  );
  const terrains: TerrainDefinition[] = [];
  for (let x = chunkRange.min[0]; x <= chunkRange.max[0]; x++) {
    for (let y = chunkRange.min[1]; y <= chunkRange.max[1]; y++) {
      terrains.push(
        ...map.loadChunkTerrains(
          new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size }),
        ),
      );
    }
  }
  return { terrains, blocks };
}

describe("test world registry", () => {
  test("every test world carries valid ids and resolvable generators", () => {
    const seenWorldIds = new Set<string>();
    const seenGeneratorIds = new Set<string>();
    for (const world of listTestWorlds()) {
      expect(worldIdSchema.safeParse(world.world_id).success).toBe(true);
      expect(worldNameSchema.safeParse(world.display_name).success).toBe(true);
      expect(world.description.length).toBeGreaterThan(0);
      expect(seenWorldIds.has(world.world_id)).toBe(false);
      seenWorldIds.add(world.world_id);
      const generator = world.terrain_generator;
      expect(generatorIdSchema.safeParse(generator.id).success).toBe(true);
      expect(seenGeneratorIds.has(generator.id)).toBe(false);
      seenGeneratorIds.add(generator.id);
      // Resolvable like any world's stored generator...
      expect(isKnownTerrainGeneratorId(generator.id)).toBe(true);
      expect(resolveTerrainGenerator(generator.id)).toBe(generator);
      // ...but kept out of the world-generator listing players pick from
      // (the wiki documents them in their own section, tagged "Test only").
      expect(listTerrainGeneratorIds()).not.toContain(generator.id);
      expect(isTestWorldId(world.world_id)).toBe(true);
      expect(resolveTestWorld(world.world_id)).toBe(world);
      expect(isValidMobSpawningSetting(world.mob_spawning)).toBe(true);
      expect(isValidMobDespawningSetting(world.mob_despawning)).toBe(true);
    }
  });

  test("the non-combat fixtures spawn no mobs at all, so mobs can never flake a test", () => {
    expect(FlatTestWorld.mob_spawning).toBe("no-mobs");
    expect(BridgeTestWorld.mob_spawning).toBe("no-mobs");
    expect(ParkourTestWorld.mob_spawning).toBe("no-mobs");
    expect(FarmTestWorld.mob_spawning).toBe("no-mobs");
    expect(LakeTestWorld.mob_spawning).toBe("no-mobs");
  });

  test("fixtures never despawn hand-placed mobs, so a test finds them where it left them", () => {
    expect(FlatTestWorld.mob_despawning).toBe("never");
    expect(BridgeTestWorld.mob_despawning).toBe("never");
    expect(ParkourTestWorld.mob_despawning).toBe("never");
    expect(FarmTestWorld.mob_despawning).toBe("never");
    expect(LakeTestWorld.mob_despawning).toBe("never");
  });

  test("ordinary world ids are not test worlds", () => {
    expect(isTestWorldId("lorahworld")).toBe(false);
    expect(resolveTestWorld("lorahworld")).toBeNull();
  });

  test("the flat, bridge and parkour test worlds are registered", () => {
    expect(resolveTestWorld(FLAT_TEST_WORLD_ID)).toBe(FlatTestWorld);
    expect(resolveTestWorld(BRIDGE_TEST_WORLD_ID)).toBe(BridgeTestWorld);
    expect(resolveTestWorld(PARKOUR_TEST_WORLD_ID)).toBe(ParkourTestWorld);
    expect(resolveTestWorld(FARM_TEST_WORLD_ID)).toBe(FarmTestWorld);
    expect(resolveTestWorld(LAKE_TEST_WORLD_ID)).toBe(LakeTestWorld);
  });
});

describe("flat test world", () => {
  test("every chunk is flat grass at ground height 0, with no blocks", () => {
    const { terrains, blocks } = generateTestWorldArea(FlatTestWorld, {
      min: [-3, -3],
      max: [3, 3],
    });
    expect(terrains.length).toBe(7 * 7);
    for (const terrain of terrains) {
      expect(terrain.geometry_type).toBe("flat");
      expect(terrain.terrain_type).toBe("GRASS");
      expect(terrain.origin[1]).toBe(FLAT_TEST_WORLD_GROUND_Y);
    }
    expect(Object.keys(blocks.blocks)).toHaveLength(0);
  });
});

describe("voxel bridge test world", () => {
  const layout = bridgeTestWorldLayout(chunk_size);

  test("the deck is flush with both rims: ground height along the bridge centerline never drops", () => {
    const { terrains, blocks } = generateTestWorldArea(BridgeTestWorld, {
      min: [-1, -1],
      max: [3, 1],
    });
    const sampleGround = createWorldGroundHeightSampler(
      terrains,
      blocks,
      chunk_size,
    );
    const z = layout.bridge_z_cell + 0.5;
    for (
      let x = layout.trench_min_x - 2 + 0.25;
      x < layout.trench_max_x + 2;
      x += 0.25
    ) {
      expect(sampleGround(x, z)).toBe(layout.deck_top_y);
    }
  });

  test("beside the bridge the trench really is a pit down to the stone floor", () => {
    const { terrains, blocks } = generateTestWorldArea(BridgeTestWorld, {
      min: [-1, -1],
      max: [3, 1],
    });
    const sampleGround = createWorldGroundHeightSampler(
      terrains,
      blocks,
      chunk_size,
    );
    const mid_x = (layout.trench_min_x + layout.trench_max_x) / 2;
    expect(sampleGround(mid_x, layout.bridge_z_cell + 2.5)).toBe(
      layout.floor_y,
    );
    expect(sampleGround(mid_x, layout.bridge_z_cell - 1.5)).toBe(
      layout.floor_y,
    );
    // The rims sit at ground level on both sides
    expect(sampleGround(layout.trench_min_x - 1, layout.bridge_z_cell + 2.5)).toBe(
      layout.rim_y,
    );
    expect(sampleGround(layout.trench_max_x + 1, layout.bridge_z_cell + 2.5)).toBe(
      layout.rim_y,
    );
  });

  test("the deck spans the whole trench and stays inside the trench chunk", () => {
    expect(layout.bridge_cells.length).toBe(chunk_size);
    const trenchChunkId =
      `(${BRIDGE_TEST_WORLD_TRENCH_CHUNK_X},${BRIDGE_TEST_WORLD_BRIDGE_CHUNK_Y})` as const;
    for (const [x, y, z] of layout.bridge_cells) {
      expect(blockCellChunkId(x, z, chunk_size)).toBe(trenchChunkId);
      // Deck top ([y, y+1) cells) is flush with the rims
      expect(y + 1).toBe(layout.deck_top_y);
    }
  });

  test("both trench walls are sealed with cliff faces by the rim chunks", () => {
    const westRim = generateTestWorldArea(BridgeTestWorld, {
      min: [BRIDGE_TEST_WORLD_TRENCH_CHUNK_X - 1, 0],
      max: [BRIDGE_TEST_WORLD_TRENCH_CHUNK_X - 1, 0],
    });
    const eastRim = generateTestWorldArea(BridgeTestWorld, {
      min: [BRIDGE_TEST_WORLD_TRENCH_CHUNK_X + 1, 0],
      max: [BRIDGE_TEST_WORLD_TRENCH_CHUNK_X + 1, 0],
    });
    const trench = generateTestWorldArea(BridgeTestWorld, {
      min: [BRIDGE_TEST_WORLD_TRENCH_CHUNK_X, 0],
      max: [BRIDGE_TEST_WORLD_TRENCH_CHUNK_X, 0],
    });

    const cliffFaces = (
      terrains: TerrainDefinition[],
    ): CliffTerrainDefinition[] =>
      terrains.filter(
        (t): t is CliffTerrainDefinition => t.geometry_type === "cliff",
      );

    const westFaces = cliffFaces(westRim.terrains);
    expect(westFaces.map((face) => face.facing)).toEqual(["east"]);
    const eastFaces = cliffFaces(eastRim.terrains);
    expect(eastFaces.map((face) => face.facing)).toEqual(["west"]);
    // The lower trench chunk emits no faces (the higher side owns them)
    expect(cliffFaces(trench.terrains)).toHaveLength(0);

    for (const face of [...westFaces, ...eastFaces]) {
      expect(face.origin[1]).toBe(layout.floor_y);
      expect(face.base_end).toBe(layout.floor_y);
      expect(face.top_start).toBe(layout.rim_y);
      expect(face.top_end).toBe(layout.rim_y);
      // Runs the full chunk border north-south
      expect(face.width).toBe(0);
      expect(face.length).toBe(chunk_size);
    }
  });

  test("generation is deterministic: the same scene comes out every time", () => {
    const stripIds = (terrains: TerrainDefinition[]) =>
      terrains
        .map(({ id: _id, ...rest }) => rest)
        .sort((a, b) =>
          JSON.stringify(a).localeCompare(JSON.stringify(b)),
        );
    const first = generateTestWorldArea(BridgeTestWorld, {
      min: [0, -1],
      max: [2, 1],
    });
    const second = generateTestWorldArea(BridgeTestWorld, {
      min: [0, -1],
      max: [2, 1],
    });
    expect(stripIds(second.terrains)).toEqual(stripIds(first.terrains));
    expect(second.blocks.blocks).toEqual(first.blocks.blocks);
  });
});

describe("parkour test world", () => {
  // Chunks covering the whole course (x up to 25, z up to 46)
  const area = { min: [-1, -1] as [number, number], max: [3, 5] as [number, number] };

  test("generates every course block exactly where the layout puts it, and nothing else", () => {
    const { blocks } = generateTestWorldArea(ParkourTestWorld, area);
    const expected = new Map<string, WorldBlockDefinition>();
    for (const station of listParkourStations()) {
      for (const block of parkourStationBlocks(station)) {
        const key = blockCellKey(...block.position);
        // Stations (and a station's stairs and supports) never share a cell
        expect(expected.has(key)).toBe(false);
        expected.set(key, block);
      }
    }
    expect(Object.keys(blocks.blocks).sort()).toEqual([...expected.keys()].sort());
    for (const [key, block] of expected) {
      expect(blocks.blocks[key]!.block_type).toBe(block.block_type);
      expect(blocks.blocks[key]!.facing).toBe(block.facing);
    }
  });

  test("the course is built on flat grass at height 0, clear of the random spawn area", () => {
    const { terrains } = generateTestWorldArea(ParkourTestWorld, area);
    for (const terrain of terrains) {
      expect(terrain.geometry_type).toBe("flat");
      expect(terrain.origin[1]).toBe(0);
    }
    // generateRandomSpawnLocation: x in [-4, 4], z in [0, 8]
    for (const station of listParkourStations()) {
      for (const { position: [x] } of parkourStationBlocks(station)) {
        expect(x).toBeGreaterThan(4 + 1);
      }
    }
  });
});

describe("farm test world", () => {
  const area = { min: [-2, -1] as [number, number], max: [2, 1] as [number, number] };

  test("lays out wheat and hives at every stage, soil and flowers, and nothing else", () => {
    const { blocks, terrains } = generateTestWorldArea(FarmTestWorld, area);
    const expected = listFarmTestWorldBlocks();
    expect(Object.keys(blocks.blocks)).toHaveLength(expected.length);
    for (const { block_type, cell, growth_stage } of expected) {
      const block = blocks.blocks[blockCellKey(...cell)];
      expect(block?.block_type).toBe(block_type);
      expect(block?.growth_stage).toBe(growth_stage);
    }
    const layout = farmTestWorldLayout();
    expect(layout.wheat.map((cell) => blocks.blocks[blockCellKey(...cell)]!.growth_stage)).toEqual([0, 1, 2, 3, 4]);
    expect(layout.hives.map((cell) => blocks.blocks[blockCellKey(...cell)]!.growth_stage)).toEqual([0, 1, 2, 3, 4]);
    // Every growing block is in the growth index
    expect(Object.keys(blocks.growth_progress)).toHaveLength(layout.wheat.length + layout.hives.length + 1);
    for (const terrain of terrains) {
      expect(terrain.terrain_type).toBe("GRASS");
      expect(terrain.origin[1]).toBe(0);
    }
  });

  test("the hive row has the flower bed in reach, the lone hive none, and the spawn is clear", () => {
    const layout = farmTestWorldLayout();
    const inReach = (hive: readonly number[], flower: readonly number[]) =>
      Math.max(Math.abs(hive[0]! - flower[0]!), Math.abs(hive[2]! - flower[2]!)) <= BEE_HIVE_FLOWER_RADIUS;
    for (const hive of layout.hives) {
      expect(layout.flowers.some((flower) => inReach(hive, flower))).toBe(true);
    }
    expect(layout.flowers.some((flower) => inReach(layout.lone_hive, flower))).toBe(false);
    // generateRandomSpawnLocation: x in [-4, 4], z in [0, 8]
    for (const { cell } of listFarmTestWorldBlocks()) {
      expect(cell[0] > 4 || cell[0] < -4 || cell[2] < 0).toBe(true);
    }
  });
});

describe("lake test world", () => {
  const area = { min: [-2, -2] as [number, number], max: [4, 2] as [number, number] };

  test("lays out dry land round spawn, the beach, the deep water and the pier", () => {
    const { blocks, terrains } = generateTestWorldArea(LakeTestWorld, area);
    const expected = listLakeTestWorldBlocks();
    expect(Object.keys(blocks.blocks)).toHaveLength(expected.length);
    for (const block of expected) {
      expect(blocks.blocks[blockCellKey(...block.position)]?.block_type).toBe("STONE_BRICKS");
    }
    const layout = lakeTestWorldLayout();
    const world = createWorldCollision(terrains, blocks, chunk_size);
    // generateRandomSpawnLocation: x in [-4, 4], z in [0, 8] — all dry land
    for (const [x, z] of [[-4, 0], [4, 8], [0, 4]] as const) {
      expect(world.sampleTerrainHeight(x, z)).toBeCloseTo(layout.land_y, 6);
      expect(world.sampleWaterLevel!(x, z)).toBeNull();
    }
    // The shallows off the beach, then water deep enough to swim in
    expect(world.sampleWaterLevel!(layout.beach_x + 3, 5)).toBe(LAKE_TEST_WORLD_WATER_LEVEL);
    const float_depth = SWIM_FLOAT_SUBMERSION * getPlayerCollisionBody(null).height;
    expect(LAKE_TEST_WORLD_WATER_LEVEL - world.sampleTerrainHeight(layout.beach_x + 3, 5)).toBeLessThan(float_depth);
    expect(world.sampleTerrainHeight(layout.deep_x + 4, 5)).toBeCloseTo(layout.deep_floor_y, 6);
    // The pier's deck a block over the water, out past the deep water's edge
    expect(layout.pier.top_y - LAKE_TEST_WORLD_WATER_LEVEL).toBe(1);
    expect(layout.pier.max_x).toBeGreaterThan(layout.deep_x + 4);
    expect(blocks.blocks[blockCellKey(layout.pier.max_x, layout.pier.top_y - 1, layout.pier.min_z)]).toBeDefined();
  });
});
