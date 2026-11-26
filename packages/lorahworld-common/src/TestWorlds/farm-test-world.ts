// farm-test-world.ts
//
// The farm test world: the flat test world's endless grass plane with a
// small farm laid out near spawn (see @/Farming) — a row of wheat at every
// growth stage beside a patch of bare tilled soil, a row of bee hives at
// every fill stage beside a flower bed, and one full hive out on its own
// with no flowers in reach. Farming e2e tests and visual checks start from
// here without waiting minutes for anything to grow; boot a server with
// DEFAULT_WORLD_ID=test-farm to see it yourself.

import type { TerrainDefinition } from "@/Terrain";
import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import {
  blockCellChunkId,
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import { DEFAULT_WORLD_MOVEMENT_FRICTION } from "@/WorldDefinition";
import type { ITestWorldDefinition } from "./ITestWorldDefinition";

export const FARM_TEST_WORLD_GENERATOR_ID = "test_farm_v1" as const;
export const FARM_TEST_WORLD_ID = "test-farm" as const;

/** Ground height everywhere in the farm test world. */
export const FARM_TEST_WORLD_GROUND_Y = 0 as const satisfies number;

/** One block of the farm: its type, cell and (for a growing block) stage. */
export interface IFarmTestWorldBlock {
  block_type: BlockType;
  cell: BlockCellPosition;
  growth_stage?: number;
}

/** Where the farm's pieces stand, for tests to find them. */
export interface IFarmTestWorldLayout {
  /** Wheat at stages 0 (sprouts) to 4 (ripe), west to east. */
  wheat: readonly BlockCellPosition[];
  /** Tilled soil with nothing sown on it yet. */
  bare_soil: BlockCellPosition;
  /** Hives at stages 0 (empty) to 4 (full), west to east, by the flower bed. */
  hives: readonly BlockCellPosition[];
  /** The flower bed in the hives' reach. */
  flowers: readonly BlockCellPosition[];
  /** A full hive with no flowers in reach (its bees just circle it). */
  lone_hive: BlockCellPosition;
}

const Y = FARM_TEST_WORLD_GROUND_Y;

/**
 * The farm starts this far east, clear of where players spawn
 * (`generateRandomSpawnLocation`: x in [-4, 4], z in [0, 8]).
 */
const FARM_WEST_X = 6;

export function farmTestWorldLayout(): IFarmTestWorldLayout {
  return {
    wheat: [0, 1, 2, 3, 4].map((stage): BlockCellPosition => [FARM_WEST_X + stage, Y, 3]),
    bare_soil: [FARM_WEST_X + 5, Y, 3],
    hives: [0, 1, 2, 3, 4].map((stage): BlockCellPosition => [FARM_WEST_X + stage * 2, Y, -3]),
    flowers: Array.from({ length: 10 }, (_, i): BlockCellPosition => [FARM_WEST_X + i, Y, -5]),
    lone_hive: [-14, Y, -3],
  };
}

/** The farm's blocks: everything the layout names, with its stage. */
export function listFarmTestWorldBlocks(): IFarmTestWorldBlock[] {
  const layout = farmTestWorldLayout();
  return [
    ...layout.wheat.map((cell, stage) => ({ block_type: "WHEAT" as const, cell, growth_stage: stage })),
    { block_type: "TILLED_SOIL", cell: layout.bare_soil },
    ...layout.hives.map((cell, stage) => ({ block_type: "BEE_HIVE" as const, cell, growth_stage: stage })),
    ...layout.flowers.map((cell, i) => ({
      block_type: i % 2 === 0 ? ("DAISY" as const) : ("POPPY" as const),
      cell,
    })),
    { block_type: "BEE_HIVE", cell: layout.lone_hive, growth_stage: 4 },
  ];
}

export const FarmTestWorldTerrainGenerator: IChunkTerrainGenerator = {
  id: FARM_TEST_WORLD_GENERATOR_ID,
  display_name: "Farm Test World",
  description:
    "E2e test fixture: flat grass at height 0 with a small farm near spawn " +
    "— wheat at every growth stage beside bare tilled soil, bee hives at " +
    "every fill stage beside a flower bed, and a full hive on its own. " +
    "Exercises farming (growth, harvesting, sowing, the bees) without " +
    "waiting for anything to grow.",
  generateChunkTerrain(chunkCoords, { config, isTerrainIdTaken }) {
    const chunk_size: number = config.chunk_size;
    const terrain: TerrainDefinition = {
      type: "terrain",
      terrain_type: "GRASS",
      geometry_type: "flat",
      length: chunk_size,
      width: chunk_size,
      origin: [chunkCoords.x * chunk_size, Y, chunkCoords.y * chunk_size],
      id: generateUniqueTerrainId(isTerrainIdTaken),
    };
    return [terrain];
  },
  generateChunkBlocks(chunkCoords, { config }) {
    const chunk_id = `(${chunkCoords.x},${chunkCoords.y})`;
    return listFarmTestWorldBlocks()
      .filter(({ cell }) => blockCellChunkId(cell[0], cell[2], config.chunk_size) === chunk_id)
      .map(({ block_type, cell, growth_stage }): WorldBlockDefinition =>
        createWorldBlock(
          block_type,
          cell,
          growth_stage !== undefined ? { growth_stage } : undefined,
        ),
      );
  },
};

export const FarmTestWorld: ITestWorldDefinition = {
  world_id: FARM_TEST_WORLD_ID,
  display_name: "Farm Test World",
  description: FarmTestWorldTerrainGenerator.description,
  // Non-combat fixture: nothing may trample the farm or bite the farmer
  mob_spawning: "no-mobs",
  mob_despawning: "never",
  inventory_on_death: "keep_all",
  dungeon_portals: "disabled",
  building: "enabled",
  pvp: "enabled",
  movement_friction: DEFAULT_WORLD_MOVEMENT_FRICTION,
  atmosphere: "overworld",
  terrain_generator: FarmTestWorldTerrainGenerator,
};

export default FarmTestWorld;
