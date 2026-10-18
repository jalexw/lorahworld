// surface-terrain.ts
//
// What ground lies under a point of a game state's loaded world: the
// highest loaded surface (flat tile or ramp) over it, found through the
// terrain's chunk index. The flower field reads it to find level grass;
// the mob spawner reads the surface's terrain type to decide which mobs
// may appear on it (the turkeys of the autumn forests).

import {
  isSurfaceTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainType,
} from "@/Terrain";
import {
  terrainSurfaceHeightAt,
  terrainSurfaceTypeAt,
} from "@/Terrain/TerrainGeometry";
import type { ILorahworldServerGameState } from "./game-state-schema";

/** The loaded surface terrain of every chunk the square [min, max] (x and z) touches. */
export function surfaceTerrainsNear(
  state: ILorahworldServerGameState,
  chunk_size: number,
  min: readonly [x: number, z: number],
  max: readonly [x: number, z: number],
): SurfaceTerrainDefinition[] {
  const terrains: SurfaceTerrainDefinition[] = [];
  for (let chunk_x = Math.floor(min[0] / chunk_size); chunk_x <= Math.floor(max[0] / chunk_size); chunk_x++) {
    for (let chunk_y = Math.floor(min[1] / chunk_size); chunk_y <= Math.floor(max[1] / chunk_size); chunk_y++) {
      for (const id of state.terrain.chunks[`(${chunk_x},${chunk_y})`] ?? []) {
        const terrain = state.terrain.terrains[id];
        if (terrain && isSurfaceTerrainDefinition(terrain)) {
          terrains.push(terrain);
        }
      }
    }
  }
  return terrains;
}

/** The highest of the given surfaces over a point, and its height; null over none of them. */
export function surfaceAt(
  terrains: readonly SurfaceTerrainDefinition[],
  x: number,
  z: number,
): { terrain: SurfaceTerrainDefinition; height: number } | null {
  let highest: { terrain: SurfaceTerrainDefinition; height: number } | null = null;
  for (const terrain of terrains) {
    const height = terrainSurfaceHeightAt(terrain, x, z);
    if (height !== null && (highest === null || height > highest.height)) {
      highest = { terrain, height };
    }
  }
  return highest;
}

/**
 * The terrain type of the highest loaded surface over a point of the
 * world (on smooth ground, the material of the column there — the sand of
 * a shore, the ice of a frozen lake); null over ground that is not loaded.
 */
export function surfaceTerrainTypeAt(
  state: ILorahworldServerGameState,
  chunk_size: number,
  x: number,
  z: number,
): TerrainType | null {
  const terrains = surfaceTerrainsNear(state, chunk_size, [x, z], [x, z]);
  const surface = surfaceAt(terrains, x, z);
  return surface ? terrainSurfaceTypeAt(surface.terrain, x, z) : null;
}
