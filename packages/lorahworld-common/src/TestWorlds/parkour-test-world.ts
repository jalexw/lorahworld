// parkour-test-world.ts
//
// The parkour test world: the flat test world's endless grass plane with
// the parkour course built on it in solid blocks (see
// `parkour-course-layout.ts`) — a ledge, a wall, a staircase, a one-block
// hallway, a roofed tunnel, a gap jump, a corner squeeze, an overhead
// beam and a flight of stone stairs. The movement physics' parkour suites walk it; boot a server with
// DEFAULT_WORLD_ID=test-parkour to run it yourself.

import type { TerrainDefinition } from "@/Terrain";
import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import { blockCellChunkId, type WorldBlockDefinition } from "@/Blocks/Block";
import { DEFAULT_WORLD_MOVEMENT_FRICTION } from "@/WorldDefinition";
import type { ITestWorldDefinition } from "./ITestWorldDefinition";
import {
  listParkourStations,
  parkourStationBlocks,
} from "./parkour-course-layout";

export const PARKOUR_TEST_WORLD_GENERATOR_ID = "test_parkour_v1" as const;
export const PARKOUR_TEST_WORLD_ID = "test-parkour" as const;

/** Ground height everywhere off the course. */
export const PARKOUR_TEST_WORLD_GROUND_Y = 0 as const satisfies number;

export const ParkourTestWorldTerrainGenerator: IChunkTerrainGenerator = {
  id: PARKOUR_TEST_WORLD_GENERATOR_ID,
  display_name: "Parkour Test World",
  description:
    "E2e test fixture: flat grass at height 0 with a block parkour course " +
    "east of spawn — a one-block ledge, a two-block wall, a staircase, a " +
    "one-block-wide hallway, a roofed tunnel three blocks high, a gap " +
    "between pillars, two pillars touching at a corner, an overhead beam " +
    "and a flight of stone stairs. Exercises player body collision: climbing what a jump reaches, " +
    "fitting through what the body fits, and never passing into a wall.",
  generateChunkTerrain(chunkCoords, { config, isTerrainIdTaken }) {
    const chunk_size: number = config.chunk_size;
    const terrain: TerrainDefinition = {
      type: "terrain",
      terrain_type: "GRASS",
      geometry_type: "flat",
      length: chunk_size,
      width: chunk_size,
      origin: [
        chunkCoords.x * chunk_size,
        PARKOUR_TEST_WORLD_GROUND_Y,
        chunkCoords.y * chunk_size,
      ],
      id: generateUniqueTerrainId(isTerrainIdTaken),
    };
    return [terrain];
  },
  generateChunkBlocks(chunkCoords, { config }) {
    const chunk_id = `(${chunkCoords.x},${chunkCoords.y})`;
    const blocks: WorldBlockDefinition[] = [];
    for (const station of listParkourStations()) {
      for (const block of parkourStationBlocks(station)) {
        const [x, , z] = block.position;
        if (blockCellChunkId(x, z, config.chunk_size) === chunk_id) {
          blocks.push(block);
        }
      }
    }
    return blocks;
  },
};

export const ParkourTestWorld: ITestWorldDefinition = {
  world_id: PARKOUR_TEST_WORLD_ID,
  display_name: "Parkour Test World",
  description: ParkourTestWorldTerrainGenerator.description,
  // Non-combat fixture: nothing may shove a player off a jump
  mob_spawning: "no-mobs",
  mob_despawning: "never",
  inventory_on_death: "keep_all",
  dungeon_portals: "disabled",
  building: "enabled",
  pvp: "enabled",
  movement_friction: DEFAULT_WORLD_MOVEMENT_FRICTION,
  atmosphere: "overworld",
  terrain_generator: ParkourTestWorldTerrainGenerator,
};

export default ParkourTestWorld;
