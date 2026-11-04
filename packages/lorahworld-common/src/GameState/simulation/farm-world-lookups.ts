// farm-world-lookups.ts
//
// The farming rules (`@/Farming`) are pure functions over injected
// lookups; these build those lookups from a game state — the world's block
// record, its terrain (through the chunk index, never a scan of the whole
// world) and its weather.

import type { ILorahworldServerGameState } from "../game-state-schema";
import {
  blockTypeLookupOf,
  isWaterNearCell,
  sampleTerrainSurface,
  surfaceTerrainsNearColumn,
  WATERING_BLOCK_TYPES,
  type TBlockTypeLookup,
} from "@/Farming/farm-surroundings";
import type { IFarmGrowthSurroundings } from "@/Farming/farm-growth";
import type { ITillingLookups } from "@/Farming/tilling";
import { worldToBlockCellCoordinate } from "@/Blocks/Block";
import { countBlocksNearCellCached } from "./nearby-block-counts";

/** What the growth boosts of the world's growing blocks look at. */
export function createFarmGrowthSurroundings(
  state: ILorahworldServerGameState,
  chunk_size: number,
): IFarmGrowthSurroundings {
  const blockTypeAt: TBlockTypeLookup = blockTypeLookupOf(state.blocks.blocks);
  return {
    // Cached per cell until a block near it changes (the flowers round a
    // hive rarely do)
    countBlocksNear: (cell, block_types, radius, vertical_radius) =>
      countBlocksNearCellCached(
        state.blocks,
        blockTypeAt,
        chunk_size,
        cell,
        block_types,
        radius,
        vertical_radius,
      ),
    // Open water on the terrain, or a block of water — a trough's, a
    // fountain's — within reach (up to `max_depth` above or below)
    isWaterNear: (cell, radius, max_depth) =>
      isWaterNearCell(state.terrain, chunk_size, cell, radius, max_depth) ||
      countBlocksNearCellCached(
        state.blocks,
        blockTypeAt,
        chunk_size,
        cell,
        WATERING_BLOCK_TYPES,
        radius,
        max_depth,
      ) > 0,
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
