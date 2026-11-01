// valley-cells.ts
//
// Small helpers over the vale's ground for the blocks laid on it: where a
// block set down on a column rests, how much the column's ground rises
// across it, and a stable hash of a cell (the vale is the same whatever the
// world's seed, so its decorations hash from the cell alone).

import { hashLatticePoint } from "@/Terrain/ChunkTerrainGenerator/noise";
import { valleyGroundHeight } from "./valley-ground";

/** The lowest and highest ground at a block column's four corners. */
export function valleyColumnGround(cell_x: number, cell_z: number): { min: number; max: number } {
  const corners: number[] = [
    valleyGroundHeight(cell_x, cell_z),
    valleyGroundHeight(cell_x + 1, cell_z),
    valleyGroundHeight(cell_x, cell_z + 1),
    valleyGroundHeight(cell_x + 1, cell_z + 1),
  ];
  return { min: Math.min(...corners), max: Math.max(...corners) };
}

/** The cell a block set down on a column rests in: the one holding its lowest ground. */
export function valleyRestingCellY(cell_x: number, cell_z: number): number {
  return Math.floor(valleyColumnGround(cell_x, cell_z).min + 1e-6);
}

/** A stable value in [0, 1) for a cell and a salt. */
export function valleyCellHash(cell_x: number, cell_z: number, salt: number): number {
  return hashLatticePoint(0x5a11e7 + salt * 0x9e37, cell_x, cell_z);
}
