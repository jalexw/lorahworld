// cell-boxes.ts
//
// Reading a solid block cell's shape — the boxes it is solid in: the whole
// cell, or a stair's tread and step — against a body's footprint or a
// point. The contact queries and the heightfield view both read cells
// through these, so every part of the physics sees a stair the same way.

import { BLOCK_SIZE, blockCellMinCorner } from "@/Blocks/Block";
import type { ICellBox, ISolidBlockCell } from "./WorldCollision";
import type { IBodyFootprint } from "./body-footprint";

/** The whole cell, as a box. */
export const WHOLE_CELL_BOX: ICellBox = {
  min_x: 0,
  min_y: 0,
  min_z: 0,
  max_x: 1,
  max_y: 1,
  max_z: 1,
};

const WHOLE_CELL: readonly ICellBox[] = [WHOLE_CELL_BOX];

/** The boxes a cell is solid in. */
export function cellBoxes(cell: ISolidBlockCell): readonly ICellBox[] {
  return cell.boxes ?? WHOLE_CELL;
}

/** World height of a box's bottom in a cell. */
export function cellBoxBottom(cell: ISolidBlockCell, box: ICellBox): number {
  return blockCellMinCorner(cell.y) + box.min_y * BLOCK_SIZE;
}

/** World height of a box's top in a cell. */
export function cellBoxTop(cell: ISolidBlockCell, box: ICellBox): number {
  return blockCellMinCorner(cell.y) + box.max_y * BLOCK_SIZE;
}

/**
 * Whether a box of the cell in column (cell_x, cell_z) lies under some of
 * the footprint (a body flush against its side is not over it: the
 * footprint is inset).
 */
export function isCellBoxUnderFootprint(
  box: ICellBox,
  cell_x: number,
  cell_z: number,
  footprint: IBodyFootprint,
): boolean {
  const x0: number = blockCellMinCorner(cell_x);
  const z0: number = blockCellMinCorner(cell_z);
  return (
    footprint.min_x < x0 + box.max_x * BLOCK_SIZE &&
    footprint.max_x > x0 + box.min_x * BLOCK_SIZE &&
    footprint.min_z < z0 + box.max_z * BLOCK_SIZE &&
    footprint.max_z > z0 + box.min_z * BLOCK_SIZE
  );
}

/**
 * The highest top, no higher than `reach`, of the cell's boxes under the
 * footprint — what the cell offers a body to stand on — or null.
 */
export function cellTopWithinReach(
  cell: ISolidBlockCell,
  cell_x: number,
  cell_z: number,
  footprint: IBodyFootprint,
  reach: number,
): number | null {
  let highest: number | null = null;
  for (const box of cellBoxes(cell)) {
    const top: number = cellBoxTop(cell, box);
    if (
      top <= reach &&
      (highest === null || top > highest) &&
      isCellBoxUnderFootprint(box, cell_x, cell_z, footprint)
    ) {
      highest = top;
    }
  }
  return highest;
}

/**
 * Whether any of the cell's boxes under the footprint reaches into the
 * open height span (bottom, top).
 */
export function cellOverlapsSpan(
  cell: ISolidBlockCell,
  cell_x: number,
  cell_z: number,
  footprint: IBodyFootprint,
  bottom: number,
  top: number,
): boolean {
  for (const box of cellBoxes(cell)) {
    if (
      cellBoxBottom(cell, box) < top &&
      cellBoxTop(cell, box) > bottom &&
      isCellBoxUnderFootprint(box, cell_x, cell_z, footprint)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * The lowest bottom, no lower than `from`, of the cell's boxes under the
 * footprint — where a head rising from `from` would meet the cell — or
 * null.
 */
export function cellBottomFrom(
  cell: ISolidBlockCell,
  cell_x: number,
  cell_z: number,
  footprint: IBodyFootprint,
  from: number,
): number | null {
  let lowest: number | null = null;
  for (const box of cellBoxes(cell)) {
    const bottom: number = cellBoxBottom(cell, box);
    if (
      bottom >= from &&
      (lowest === null || bottom < lowest) &&
      isCellBoxUnderFootprint(box, cell_x, cell_z, footprint)
    ) {
      lowest = bottom;
    }
  }
  return lowest;
}

/**
 * The top of the cell's boxes over the point (fx, fz) — fractions of the
 * cell across x and z — or null where none is.
 */
export function cellTopAtPoint(
  cell: ISolidBlockCell,
  fx: number,
  fz: number,
): number | null {
  if (!cell.boxes) {
    return cellBoxTop(cell, WHOLE_CELL_BOX); // all of it, whatever the rounding
  }
  let highest: number | null = null;
  for (const box of cell.boxes) {
    if (fx < box.min_x || fx >= box.max_x || fz < box.min_z || fz >= box.max_z) {
      continue;
    }
    const top: number = cellBoxTop(cell, box);
    if (highest === null || top > highest) {
      highest = top;
    }
  }
  return highest;
}
