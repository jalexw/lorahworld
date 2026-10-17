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
import type { TerrainType } from "@/Terrain";
import { terrainSurfaceTypeAt } from "@/Terrain/TerrainGeometry";
import { terrainRestingCellY } from "@/Terrain/resting-cell";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { surfaceAt, surfaceTerrainsNear } from "../surface-terrain";

/**
 * The terrain a flower field grows on: the lush grass, the savanna's dry
 * grass and the autumn forest's leaf-strewn grass.
 */
export const FLOWER_FIELD_TERRAIN_TYPES: ReadonlySet<TerrainType> = new Set<TerrainType>([
  "GRASS",
  "DRY_GRASS",
  "AUTUMN_GRASS",
]);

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
      if (!surface || Math.abs(surface.height - cy) > radius) {
        continue;
      }
      // Level ground only: a flat tile, or a gentle, dry column of smooth ground
      const y: number | null =
        surface.terrain.geometry_type === "flat"
          ? blockCellIndexAtSurface(surface.height)
          : surface.terrain.geometry_type === "heightfield"
            ? terrainRestingCellY(surface.terrain, x, z)
            : null;
      const terrain_type = terrainSurfaceTypeAt(surface.terrain, wx, wz);
      if (y === null || !terrain_type || !FLOWER_FIELD_TERRAIN_TYPES.has(terrain_type)) {
        continue;
      }
      const cell: BlockCellPosition = [x, y, z];
      if (!isBlockYInWorldBounds(y) || getWorldBlock(state.blocks, cell)) {
        continue;
      }
      cells.push(cell);
    }
  }
  return cells;
}
