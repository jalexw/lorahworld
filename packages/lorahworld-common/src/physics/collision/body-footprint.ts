// body-footprint.ts
//
// A body's footprint on the ground plane — the square it covers — and the
// two things read off it: the block columns it stands in, and the highest
// terrain beneath it.

import {
  blockCellMinCorner,
  worldToBlockCellCoordinate,
} from "@/Blocks/Block";
import type { IWorldCollision } from "./WorldCollision";

/**
 * How far inside its true edges a footprint is measured, so a body resting
 * flush against a block face (or exactly on a lattice line) does not count
 * as standing in the column behind it. Far below CONTACT_SKIN, the gap
 * movement leaves between a body and what it rests against.
 */
export const FOOTPRINT_INSET = 1e-6 as const satisfies number;

export interface IBodyFootprint {
  readonly min_x: number;
  readonly max_x: number;
  readonly min_z: number;
  readonly max_z: number;
}

export function bodyFootprint(
  x: number,
  z: number,
  radius: number,
): IBodyFootprint {
  const inset: number = Math.min(FOOTPRINT_INSET, radius / 2);
  return {
    min_x: x - radius + inset,
    max_x: x + radius - inset,
    min_z: z - radius + inset,
    max_z: z + radius - inset,
  };
}

/**
 * Visit every block column the footprint covers. Stops early (returning
 * true) as soon as `visit` returns true.
 */
export function someFootprintColumn(
  footprint: IBodyFootprint,
  visit: (cell_x: number, cell_z: number) => boolean,
): boolean {
  const last_x: number = worldToBlockCellCoordinate(footprint.max_x);
  const last_z: number = worldToBlockCellCoordinate(footprint.max_z);
  for (let cx = worldToBlockCellCoordinate(footprint.min_x); cx <= last_x; cx++) {
    for (let cz = worldToBlockCellCoordinate(footprint.min_z); cz <= last_z; cz++) {
      if (visit(cx, cz)) {
        return true;
      }
    }
  }
  return false;
}

/** The span's two ends plus every lattice line strictly inside it. */
function latticeSamplePoints(min: number, max: number): number[] {
  const points: number[] = [min];
  for (
    let cell = worldToBlockCellCoordinate(min) + 1;
    blockCellMinCorner(cell) < max;
    cell++
  ) {
    points.push(blockCellMinCorner(cell));
  }
  points.push(max);
  return points;
}

/**
 * The highest terrain surface anywhere under the footprint. Terrain pieces
 * are tiles laid on the block lattice, each flat, a linear ramp, or a
 * heightfield whose vertices sit on the lattice (bilinear — linear along
 * each axis — within every block column, the ice of frozen water a level
 * floor under it), so the lattice lines cut the footprint into pieces that
 * each lie on one such patch — and every one of them peaks at a corner.
 * Sampling the corners of those pieces is therefore exact, not an
 * approximation.
 */
export function maxTerrainHeightUnderFootprint(
  collision: IWorldCollision,
  footprint: IBodyFootprint,
): number {
  const xs: number[] = latticeSamplePoints(footprint.min_x, footprint.max_x);
  const zs: number[] = latticeSamplePoints(footprint.min_z, footprint.max_z);
  let highest: number = -Infinity;
  for (const x of xs) {
    for (const z of zs) {
      highest = Math.max(highest, collision.sampleTerrainHeight(x, z));
    }
  }
  return highest;
}
