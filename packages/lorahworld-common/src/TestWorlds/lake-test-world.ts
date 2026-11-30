// lake-test-world.ts
//
// The lake test world: grassland at height 1 around spawn, a sandy beach
// shelving down into a lake of open water at 0 that turns deep (six blocks)
// a little way out and runs on east for ever, and a stone pier from the
// shore out over the deep water with its deck a block over the surface.
// Exercises swimming (wading in off the beach, floating, diving, hauling
// out onto the pier from the water) and fishing (casting off the pier's
// end into deep water); boot a server with DEFAULT_WORLD_ID=test-lake to
// try them yourself.

import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import {
  blockCellChunkId,
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { DEFAULT_WORLD_MOVEMENT_FRICTION } from "@/WorldDefinition";
import type { ITestWorldDefinition } from "./ITestWorldDefinition";

export const LAKE_TEST_WORLD_GENERATOR_ID = "test_lake_v1" as const;
export const LAKE_TEST_WORLD_ID = "test-lake" as const;

/** The lake's surface. */
export const LAKE_TEST_WORLD_WATER_LEVEL = 0 as const satisfies number;

/** Where things stand in the lake world, for tests to find them. */
export interface ILakeTestWorldLayout {
  /** Height of the grassland round spawn (x up to `beach_x`). */
  land_y: number;
  /** The beach begins here and shelves down eastward... */
  beach_x: number;
  /** ...to the edge of the deep water here, */
  deep_x: number;
  /** whose bed lies here. */
  deep_floor_y: number;
  /** The pier's deck: the cells' x span, z span and the deck's top. */
  pier: { min_x: number; max_x: number; min_z: number; max_z: number; top_y: number };
}

export function lakeTestWorldLayout(): ILakeTestWorldLayout {
  return {
    land_y: 1,
    beach_x: 8,
    deep_x: 18,
    deep_floor_y: -6,
    pier: { min_x: 10, max_x: 26, min_z: -6, max_z: -4, top_y: 1 },
  };
}

/** The ground's height at world (x, z): land, beach, then the lake bed. */
export function lakeTestWorldGroundHeight(x: number): number {
  const { land_y, beach_x, deep_x, deep_floor_y } = lakeTestWorldLayout();
  if (x <= beach_x) {
    return land_y;
  }
  // The beach shelves gently to the deep's edge, then drops to the bed
  const shelf_bottom = -2.6;
  const shelf_end = deep_x - 2;
  if (x <= shelf_end) {
    return land_y + ((shelf_bottom - land_y) * (x - beach_x)) / (shelf_end - beach_x);
  }
  if (x <= deep_x) {
    return shelf_bottom + ((deep_floor_y - shelf_bottom) * (x - shelf_end)) / (deep_x - shelf_end);
  }
  return deep_floor_y;
}

/** The pier: a stone brick deck on posts standing on the bed. */
export function listLakeTestWorldBlocks(): WorldBlockDefinition[] {
  const { pier, deep_floor_y } = lakeTestWorldLayout();
  const cells: BlockCellPosition[] = [];
  const deck_y: number = pier.top_y - 1;
  for (let x = pier.min_x; x <= pier.max_x; x++) {
    for (let z = pier.min_z; z <= pier.max_z; z++) {
      cells.push([x, deck_y, z]);
    }
    // Posts every few blocks at the deck's two edges, down to the ground
    if ((x - pier.min_x) % 4 === 2) {
      const ground: number = Math.floor(lakeTestWorldGroundHeight(x + 0.5));
      for (let y = Math.max(ground, deep_floor_y); y < deck_y; y++) {
        cells.push([x, y, pier.min_z], [x, y, pier.max_z]);
      }
    }
  }
  return cells.map((cell) => createWorldBlock("STONE_BRICKS", cell));
}

export const LakeTestWorldTerrainGenerator: IChunkTerrainGenerator = {
  id: LAKE_TEST_WORLD_GENERATOR_ID,
  display_name: "Lake Test World",
  description:
    "E2e test fixture: grassland at height 1 round spawn, a beach shelving " +
    "east into a lake of open water at 0 that turns six blocks deep a " +
    "little way out, and a stone pier over the deep water with its deck a " +
    "block above the surface. Exercises swimming and fishing.",
  generateChunkTerrain(chunkCoords, { config, isTerrainIdTaken }) {
    const chunk_size: number = config.chunk_size;
    const origin_x: number = chunkCoords.x * chunk_size;
    const { beach_x } = lakeTestWorldLayout();
    return [
      createHeightfieldTerrain({
        id: generateUniqueTerrainId(isTerrainIdTaken),
        terrain_type: origin_x + chunk_size <= beach_x ? "GRASS" : "SAND",
        origin_x,
        origin_z: chunkCoords.y * chunk_size,
        width: chunk_size,
        length: chunk_size,
        heightAt: (x: number) => lakeTestWorldGroundHeight(x),
        water: { level: LAKE_TEST_WORLD_WATER_LEVEL, frozen: false },
      }),
    ];
  },
  generateChunkBlocks(chunkCoords, { config }) {
    const chunk_id = `(${chunkCoords.x},${chunkCoords.y})`;
    return listLakeTestWorldBlocks().filter(
      (block) =>
        blockCellChunkId(block.position[0], block.position[2], config.chunk_size) === chunk_id,
    );
  },
};

export const LakeTestWorld: ITestWorldDefinition = {
  world_id: LAKE_TEST_WORLD_ID,
  display_name: "Lake Test World",
  description: LakeTestWorldTerrainGenerator.description,
  // Non-combat fixture: nothing may swim up and bite the swimmer
  mob_spawning: "no-mobs",
  mob_despawning: "never",
  inventory_on_death: "keep_all",
  dungeon_portals: "disabled",
  building: "enabled",
  pvp: "enabled",
  movement_friction: DEFAULT_WORLD_MOVEMENT_FRICTION,
  atmosphere: "overworld",
  terrain_generator: LakeTestWorldTerrainGenerator,
};

export default LakeTestWorld;
