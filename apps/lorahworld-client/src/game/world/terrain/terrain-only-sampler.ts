"use client";

import {
  TerrainHeightIndex,
  type TGroundHeightSampler,
  type TWaterLevelSampler,
} from "@lorahworld/common/TerrainGeometry";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useTerrainStore from "@/stores/useTerrainStore";

// The terrain-only ground sampler is rebuilt lazily whenever the terrain map
// object changes identity (the store replaces it on every save). Blocks are
// deliberately NOT part of this sampler: its callers test block cells
// discretely, and folding block column tops into the "terrain" would make
// the space beneath tree canopies read as solid ground.
let cachedIndex: TerrainHeightIndex | null = null;
let cachedTerrainMapRef: object | null = null;

function terrainIndex(): TerrainHeightIndex {
  const terrain_map = useTerrainStore.getState().terrain_map;
  if (!cachedIndex || cachedTerrainMapRef !== terrain_map) {
    cachedIndex = new TerrainHeightIndex(DefaultChunkSize);
    for (const terrain of Object.values(terrain_map)) {
      cachedIndex.add(terrain);
    }
    cachedTerrainMapRef = terrain_map;
  }
  return cachedIndex;
}

/**
 * The loaded terrain's surface height at a point, without the blocks —
 * shared by the crosshair's block targeting, the camera's collision and the
 * ground decorations' footing.
 */
export function terrainOnlySampler(): TGroundHeightSampler {
  return terrainIndex().sample;
}

/** The surface of the loaded open water over a point, if any (see TerrainHeightIndex). */
export function terrainWaterSampler(): TWaterLevelSampler {
  return terrainIndex().sampleWater;
}

export default terrainOnlySampler;
