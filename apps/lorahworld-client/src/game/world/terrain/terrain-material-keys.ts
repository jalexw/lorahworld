// terrain-material-keys.ts
//
// Which material a stretch of terrain geometry is drawn with, by key — a
// sunlit surface or a cliff face of a terrain type. Pure and free of
// three.js, so the geometry builders (and the worker that runs them,
// `regions/region-geometry.worker.ts`) can name materials without pulling
// in the materials themselves (`terrain-materials.ts`).

import type { TerrainType } from "@lorahworld/common/Terrain";

/** Which material a stretch of terrain geometry is drawn with. */
export type TerrainMaterialKey = `surface:${TerrainType}` | `cliff:${TerrainType}`;

export function terrainSurfaceMaterialKey(terrain_type: TerrainType): TerrainMaterialKey {
  return `surface:${terrain_type}`;
}

export function terrainCliffMaterialKey(terrain_type: TerrainType): TerrainMaterialKey {
  return `cliff:${terrain_type}`;
}
