"use client";

import type {
  TerrainHeightIndex,
  TGroundHeightSampler,
  TSurfaceTypeSampler,
  TWaterLevelSampler,
} from "@lorahworld/common/TerrainGeometry";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import useTerrainStore from "@/stores/useTerrainStore";
import { SyncedTerrainHeightIndex } from "./synced-terrain-index";

// The terrain-only ground sampler is brought up to date lazily whenever the
// terrain map object changes identity (the store replaces it on every
// save), adding and removing just the pieces that came and went. Blocks are
// deliberately NOT part of this sampler: its callers test block cells
// discretely, and folding block column tops into the "terrain" would make
// the space beneath tree canopies read as solid ground.
const synced = new SyncedTerrainHeightIndex(DefaultChunkSize);

function terrainIndex(): TerrainHeightIndex {
  synced.sync(useTerrainStore.getState().terrain_map);
  return synced.index;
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

/**
 * The material of the loaded ground at a point (sand on the shore, snow,
 * stone on a steep slope...), or null off the loaded terrain — for what the
 * air, the weather and footsteps do over it.
 */
export function terrainSurfaceTypeSampler(): TSurfaceTypeSampler {
  return terrainIndex().sampleSurfaceType;
}

export default terrainOnlySampler;
