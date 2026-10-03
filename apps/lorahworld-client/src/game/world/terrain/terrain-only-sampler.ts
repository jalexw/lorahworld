"use client";

import {
  createTerrainHeightSampler,
  type TGroundHeightSampler,
} from "@lorahworld/common/TerrainGeometry";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useTerrainStore from "@/stores/useTerrainStore";

// The terrain-only ground sampler is rebuilt lazily whenever the terrain map
// object changes identity (the store replaces it on every save). Blocks are
// deliberately NOT part of this sampler: its callers test block cells
// discretely, and folding block column tops into the "terrain" would make
// the space beneath tree canopies read as solid ground.
let cachedSampler: TGroundHeightSampler | null = null;
let cachedTerrainMapRef: object | null = null;

/**
 * The loaded terrain's surface height at a point, without the blocks —
 * shared by the crosshair's block targeting and the camera's collision.
 */
export function terrainOnlySampler(): TGroundHeightSampler {
  const terrain_map = useTerrainStore.getState().terrain_map;
  if (!cachedSampler || cachedTerrainMapRef !== terrain_map) {
    cachedSampler = createTerrainHeightSampler(
      Object.values(terrain_map),
      DefaultChunkSize,
    );
    cachedTerrainMapRef = terrain_map;
  }
  return cachedSampler;
}

export default terrainOnlySampler;
