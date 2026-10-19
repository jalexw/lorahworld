// terrain-regions.ts
//
// Terrain is drawn by region — a square of TERRAIN_REGION_CHUNKS chunks a
// side — rather than by piece: each region merges its pieces into one mesh
// (`merge-geometry.ts`), so the draw calls of a render distance grow with
// its regions, not its chunks. A piece belongs to the region its origin
// lies in (a cliff on a chunk border to the one on its far side; which
// one does not matter, only that it is one). Pure.

import type { TerrainDefinition } from "@lorahworld/common/Terrain";

/** Chunks along each side of a region: 16 chunks a region, 40 × 40 world units at the default chunk size. */
export const TERRAIN_REGION_CHUNKS = 4 as const satisfies number;

export type TerrainRegionKey = `${number},${number}`;

export function terrainRegionKey(terrain: TerrainDefinition, chunk_size: number): TerrainRegionKey {
  const span: number = chunk_size * TERRAIN_REGION_CHUNKS;
  return `${Math.floor(terrain.origin[0] / span)},${Math.floor(terrain.origin[2] / span)}`;
}

/** The world (x, z) of a region's middle. */
export function terrainRegionCenter(key: TerrainRegionKey, chunk_size: number): [number, number] {
  const span: number = chunk_size * TERRAIN_REGION_CHUNKS;
  const [x, z] = key.split(",").map(Number) as [number, number];
  return [(x + 0.5) * span, (z + 0.5) * span];
}

/** The pieces of each region, in the order given (the terrain store's, stable as chunks come and go). */
export function groupTerrainByRegion(
  terrains: readonly TerrainDefinition[],
  chunk_size: number,
): Map<TerrainRegionKey, TerrainDefinition[]> {
  const regions = new Map<TerrainRegionKey, TerrainDefinition[]>();
  for (const terrain of terrains) {
    const key: TerrainRegionKey = terrainRegionKey(terrain, chunk_size);
    let pieces = regions.get(key);
    if (!pieces) {
      pieces = [];
      regions.set(key, pieces);
    }
    pieces.push(terrain);
  }
  return regions;
}

/** Whether two piece lists hold the same definitions in the same order (the region need not be rebuilt). */
export function sameTerrainPieces(
  a: readonly TerrainDefinition[],
  b: readonly TerrainDefinition[],
): boolean {
  return a.length === b.length && a.every((piece, i) => piece === b[i]);
}
