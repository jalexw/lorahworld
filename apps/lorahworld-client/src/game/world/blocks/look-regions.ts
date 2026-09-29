// look-regions.ts
//
// Which look a many-looked plant (the wildflower's petal colours, the
// tulip's, the mushroom's red and brown...) is drawn with is decided by
// *region*, not by cell, so the flowers of one patch share a colour —
// a drift of blue wildflowers, a bed of pink tulips — instead of every cell
// rolling its own. Regions are cellular: one seed point jittered inside each
// LOOK_REGION_SIZE square of the lattice, every cell belonging to the
// nearest seed, so regions meet along ragged borders rather than a grid.
// Pure and deterministic, so every client agrees on every cell's look.

import { hashLatticePoint } from "@lorahworld/common/Terrain";

/** Side of the lattice squares the region seeds are jittered in, in cells. */
export const LOOK_REGION_SIZE = 6 as const satisfies number;

const LOOK_REGION_SEED = 0x100c_4e61;

/**
 * A roll in [0, 1) shared by every cell of the look region containing cell
 * (x, z). `salt` decorrelates independent choices (one per block type), so
 * a patch of tulips and a patch of wildflowers side by side pick their
 * colours independently.
 */
export function lookRegionRoll(x: number, z: number, salt: number): number {
  const seed = (LOOK_REGION_SEED + Math.imul(salt + 1, 0x9e37_79b9)) >>> 0;
  const square_x = Math.floor(x / LOOK_REGION_SIZE);
  const square_z = Math.floor(z / LOOK_REGION_SIZE);
  const cell_x = x + 0.5;
  const cell_z = z + 0.5;
  let nearest_distance = Number.POSITIVE_INFINITY;
  let nearest_x = square_x;
  let nearest_z = square_z;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const sx = square_x + dx;
      const sz = square_z + dz;
      const point_x = (sx + hashLatticePoint(seed, sx * 2, sz * 2)) * LOOK_REGION_SIZE;
      const point_z = (sz + hashLatticePoint(seed, sx * 2 + 1, sz * 2 + 1)) * LOOK_REGION_SIZE;
      const distance = (point_x - cell_x) ** 2 + (point_z - cell_z) ** 2;
      if (distance < nearest_distance) {
        nearest_distance = distance;
        nearest_x = sx;
        nearest_z = sz;
      }
    }
  }
  return hashLatticePoint(seed, nearest_x * 2 + 1, nearest_z * 2);
}

/** The look index in [0, count) of cell (x, z)'s region. */
export function lookRegionVariant(
  x: number,
  z: number,
  salt: number,
  count: number,
): number {
  if (count <= 1) {
    return 0;
  }
  return Math.min(count - 1, Math.floor(lookRegionRoll(x, z, salt) * count));
}
