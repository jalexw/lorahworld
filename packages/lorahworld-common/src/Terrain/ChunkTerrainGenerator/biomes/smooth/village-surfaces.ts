// village-surfaces.ts
//
// A village's square and roads on a biome_v2 tile: the columns they cover
// take the village's surface (gravel, dirt) over whatever the biome blend
// gave them — each column in one patch at most, as the tile's schema asks.

import type { HeightfieldSurfacePatch, TerrainType } from "@/Terrain";
import { getStructureDefinition, type IStructurePlan } from "@/Structures";
import { villageSurfaceAt } from "@/Villages/village-ground";

/**
 * The tile's surface patches with the villages' surfaces laid over them
 * (by column index j × chunk_size + i); the patches unchanged when no
 * village surface reaches the tile.
 */
export function withVillageSurfaces(
  patches: readonly HeightfieldSurfacePatch[] | undefined,
  villages: readonly IStructurePlan[],
  origin_x: number,
  origin_z: number,
  chunk_size: number,
): HeightfieldSurfacePatch[] | undefined {
  const surfaces = new Map<number, TerrainType>();
  for (const plan of villages) {
    const definition = getStructureDefinition(plan.structure_id);
    if (definition.layout !== "village" || !plan.village) {
      continue;
    }
    for (let j = 0; j < chunk_size; j++) {
      for (let i = 0; i < chunk_size; i++) {
        const surface = villageSurfaceAt(definition, plan.village, origin_x + i, origin_z + j);
        if (surface) {
          surfaces.set(j * chunk_size + i, surface);
        }
      }
    }
  }
  if (surfaces.size === 0) {
    return patches ? [...patches] : undefined;
  }
  const byType = new Map<TerrainType, number[]>();
  for (const patch of patches ?? []) {
    for (const cell of patch.cells) {
      if (!surfaces.has(cell)) {
        (byType.get(patch.terrain_type) ?? byType.set(patch.terrain_type, []).get(patch.terrain_type)!).push(cell);
      }
    }
  }
  for (const [cell, surface] of surfaces) {
    (byType.get(surface) ?? byType.set(surface, []).get(surface)!).push(cell);
  }
  return [...byType].map(([terrain_type, cells]) => ({ terrain_type, cells: cells.sort((a, b) => a - b) }));
}
