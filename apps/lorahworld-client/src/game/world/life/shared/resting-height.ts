// resting-height.ts
//
// Where something light dropped at a point comes to rest — a falling leaf,
// a petal: on the ground, or floating on the water over it — or null where
// the terrain is not loaded (the caller keeps what it had). Pure, with the
// terrain as samplers; `loadedRestingHeightAt` reads the loaded terrain.

import type {
  TGroundHeightSampler,
  TSurfaceTypeSampler,
  TWaterLevelSampler,
} from "@lorahworld/common/TerrainGeometry";
import {
  terrainOnlySampler,
  terrainSurfaceTypeSampler,
  terrainWaterSampler,
} from "@/game/world/terrain/terrain-only-sampler";

export interface IRestingHeightSamplers {
  height: TGroundHeightSampler;
  water: TWaterLevelSampler;
  surface: TSurfaceTypeSampler;
}

export function restingHeight(x: number, z: number, samplers: IRestingHeightSamplers): number | null {
  if (samplers.surface(x, z) === null) {
    return null;
  }
  const ground: number = samplers.height(x, z);
  const water: number | null = samplers.water(x, z);
  return water === null ? ground : Math.max(ground, water);
}

/** {@link restingHeight} over the loaded terrain (for occasional lookups, not per frame). */
export function loadedRestingHeightAt(x: number, z: number): number | null {
  return restingHeight(x, z, {
    height: terrainOnlySampler(),
    water: terrainWaterSampler(),
    surface: terrainSurfaceTypeSampler(),
  });
}
