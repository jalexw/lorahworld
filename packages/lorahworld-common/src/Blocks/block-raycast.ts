// block-raycast.ts
//
// Ray-marched targeting for block placement and breaking. The client casts a
// ray from the player's aim origin along the camera's aim direction (the
// same ray the crosshair marks and spells fly along) and walks it in small
// steps until it enters an occupied block cell or dips beneath the terrain
// surface. The result names both the cell that was hit (for breaking) and
// the empty cell in front of it (for placing).
//
// Pure math over injected lookups, so it is shared and testable: the client
// feeds it its block store and terrain sampler.

import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import {
  blockCellContaining,
  blockCellIndexAtSurface,
  blockCellKey,
  worldToBlockCellCoordinate,
  type BlockCellPosition,
} from "./Block";

/** March step in world units — small enough not to skip a 1-unit cell. */
export const BLOCK_RAYCAST_STEP = 0.05 as const satisfies number;

export interface IWorldTargetRaycastOpts {
  /** Ray start (the aim origin, e.g. player position + aim height). */
  origin: readonly [number, number, number];
  /** Ray direction; does not need to be normalized. */
  direction: readonly [number, number, number];
  /** Give up beyond this distance along the ray. */
  max_distance: number;
  /** Whether the lattice cell (x, y, z) currently holds a block. */
  isBlockAt: (x: number, y: number, z: number) => boolean;
  /**
   * Terrain surface height at (x, z). Omit to raycast against blocks only
   * (terrain never registers as a hit).
   */
  sampleTerrainHeight?: TGroundHeightSampler;
}

export type TWorldTargetRaycastHit =
  | {
      kind: "block";
      /** The occupied cell the ray entered (break target). */
      cell: BlockCellPosition;
      /**
       * The empty cell the ray was in just before entering the hit cell
       * (place target), or null when the ray started inside the hit cell.
       */
      place_cell: BlockCellPosition | null;
      distance: number;
    }
  | {
      kind: "terrain";
      /** World-space point where the ray crossed beneath the surface. */
      point: [number, number, number];
      /**
       * The lattice cell containing the surface at the hit point — a block
       * placed here rests on (or partially embeds into) the ground, which is
       * how blocks line up on the grid along sloped terrain.
       */
      place_cell: BlockCellPosition;
      distance: number;
    };

export function raycastWorldTarget(
  opts: IWorldTargetRaycastOpts,
): TWorldTargetRaycastHit | null {
  const { origin, direction, max_distance, isBlockAt, sampleTerrainHeight } =
    opts;
  const length = Math.hypot(direction[0], direction[1], direction[2]);
  if (!(length > 0) || !(max_distance > 0)) {
    return null;
  }
  const dx = direction[0] / length;
  const dy = direction[1] / length;
  const dz = direction[2] / length;

  const start_cell = blockCellContaining(origin[0], origin[1], origin[2]);
  let previous_empty_cell: BlockCellPosition | null = isBlockAt(
    start_cell[0],
    start_cell[1],
    start_cell[2],
  )
    ? null
    : start_cell;
  let previous_cell_key = blockCellKey(
    start_cell[0],
    start_cell[1],
    start_cell[2],
  );

  for (
    let distance = BLOCK_RAYCAST_STEP;
    distance <= max_distance;
    distance += BLOCK_RAYCAST_STEP
  ) {
    const px = origin[0] + dx * distance;
    const py = origin[1] + dy * distance;
    const pz = origin[2] + dz * distance;

    const cell = blockCellContaining(px, py, pz);
    const cell_key = blockCellKey(cell[0], cell[1], cell[2]);
    if (cell_key !== previous_cell_key) {
      if (isBlockAt(cell[0], cell[1], cell[2])) {
        return {
          kind: "block",
          cell,
          place_cell: previous_empty_cell,
          distance,
        };
      }
      previous_empty_cell = cell;
      previous_cell_key = cell_key;
    }

    if (sampleTerrainHeight) {
      const surface = sampleTerrainHeight(px, pz);
      if (py < surface) {
        return {
          kind: "terrain",
          point: [px, py, pz],
          // The cell resting on/containing the surface: biased upward so a
          // surface exactly on a cell boundary places on top, not buried.
          place_cell: [
            worldToBlockCellCoordinate(px),
            blockCellIndexAtSurface(surface),
            worldToBlockCellCoordinate(pz),
          ],
          distance,
        };
      }
    }
  }

  return null;
}

export default raycastWorldTarget;
