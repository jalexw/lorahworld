// flower-field-cells.ts
//
// Where a flower field may bloom: the open grass around a caster. A cell
// qualifies when the terrain surface over its centre is level grass (a
// flower on a ramp would float off the slope), it lies within the field's
// radius of the caster, and nothing stands in it yet — the block cell
// resting on that surface is empty.

import {
  blockCellCenter,
  blockCellIndexAtSurface,
  isBlockYInWorldBounds,
  worldToBlockCellCoordinate,
  type BlockCellPosition,
} from "@/Blocks/Block";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import {
  isSurfaceTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainType,
} from "@/Terrain";
import { terrainSurfaceHeightAt } from "@/Terrain/TerrainGeometry";
import type { ILorahworldServerGameState } from "../game-state-schema";

/** The terrain a flower field grows on: the lush grass and the savanna's dry grass. */
export const FLOWER_FIELD_TERRAIN_TYPES: ReadonlySet<TerrainType> = new Set<TerrainType>([
  "GRASS",
  "DRY_GRASS",
]);

/** The loaded surface terrain of every chunk the square [min, max] (x and z) touches. */
function surfaceTerrainsNear(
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

/** The highest loaded surface over a point, and its height; null over unloaded ground. */
function surfaceAt(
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
 * Every empty cell resting on level grass within `radius` of `center` (a
 * world position — the caster's feet): horizontally measured to the cell's
 * centre, and with the grass no more than `radius` above or below. Ordered
 * by row then column, so the same world always lists the same cells.
 */
export function listFlowerFieldCells(
  state: ILorahworldServerGameState,
  chunk_size: number,
  center: readonly [x: number, y: number, z: number],
  radius: number,
): BlockCellPosition[] {
  if (!(radius > 0)) {
    return [];
  }
  const [cx, cy, cz] = center;
  const terrains = surfaceTerrainsNear(state, chunk_size, [cx - radius, cz - radius], [cx + radius, cz + radius]);
  const cells: BlockCellPosition[] = [];
  const min_x = worldToBlockCellCoordinate(cx - radius);
  const max_x = worldToBlockCellCoordinate(cx + radius);
  const min_z = worldToBlockCellCoordinate(cz - radius);
  const max_z = worldToBlockCellCoordinate(cz + radius);
  for (let z = min_z; z <= max_z; z++) {
    for (let x = min_x; x <= max_x; x++) {
      const wx = blockCellCenter(x);
      const wz = blockCellCenter(z);
      if (Math.hypot(wx - cx, wz - cz) > radius) {
        continue;
      }
      const surface = surfaceAt(terrains, wx, wz);
      if (
        !surface ||
        surface.terrain.geometry_type !== "flat" ||
        !FLOWER_FIELD_TERRAIN_TYPES.has(surface.terrain.terrain_type) ||
        Math.abs(surface.height - cy) > radius
      ) {
        continue;
      }
      const y = blockCellIndexAtSurface(surface.height);
      const cell: BlockCellPosition = [x, y, z];
      if (!isBlockYInWorldBounds(y) || getWorldBlock(state.blocks, cell)) {
        continue;
      }
      cells.push(cell);
    }
  }
  return cells;
}
