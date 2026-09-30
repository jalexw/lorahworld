// farm-world-lookups.ts
//
// The farming rules (`@/Farming`) are pure functions over injected
// lookups; these build those lookups from a game state — the world's block
// record, its terrain (through the chunk index, never a scan of the whole
// world) and its weather.

import type { ILorahworldServerGameState } from "../game-state-schema";
import {
  blockTypeLookupOf,
  findBlocksNearCell,
  isWaterNearCell,
  sampleTerrainSurface,
  surfaceTerrainsNearColumn,
  type TBlockTypeLookup,
} from "@/Farming/farm-surroundings";
import type { IFarmGrowthSurroundings } from "@/Farming/farm-growth";
import type { ITillingLookups } from "@/Farming/tilling";
import { worldToBlockCellCoordinate } from "@/Blocks/Block";

/** What the growth boosts of the world's growing blocks look at. */
export function createFarmGrowthSurroundings(
  state: ILorahworldServerGameState,
  chunk_size: number,
): IFarmGrowthSurroundings {
  const blockTypeAt: TBlockTypeLookup = blockTypeLookupOf(state.blocks.blocks);
  return {
    countBlocksNear: (cell, block_types, radius, vertical_radius) =>
      findBlocksNearCell(blockTypeAt, cell, block_types, radius, vertical_radius).length,
    isWaterNear: (cell, radius, max_depth) =>
      isWaterNearCell(state.terrain, chunk_size, cell, radius, max_depth),
    weather: state.weather,
  };
}

/** What a hoe looks at: the blocks, and the terrain surface under a point. */
export function createTillingLookups(
  state: ILorahworldServerGameState,
  chunk_size: number,
): ITillingLookups {
  return {
    blockTypeAt: blockTypeLookupOf(state.blocks.blocks),
    terrainSurfaceAt: (x, z) =>
      sampleTerrainSurface(
        surfaceTerrainsNearColumn(
          state.terrain,
          chunk_size,
          worldToBlockCellCoordinate(x),
          worldToBlockCellCoordinate(z),
          0,
        ),
        x,
        z,
      ),
  };
}
