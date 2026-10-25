// shelter-probe.ts
//
// What the sky sees over a column of the world: whether a point is under
// cover — a solid block stands over it within reach (a roof, a cave's
// ceiling, a bridge; a tree's leaves are not solid and let the rain
// through) — and where falling rain lands (the top of the column's highest
// solid block, or the ground). Pure: the column's solid cells come in as
// sorted lattice y values (`solid-columns.ts`).

/** How far above a point a solid block still shelters it, in cells. */
export const SHELTER_REACH_CELLS = 24 as const satisfies number;

/** A cell must rise this far over the point to cover it (a floor at eye height does not). */
export const SHELTER_CLEARANCE = 0.05 as const satisfies number;

/**
 * Whether a solid cell in the column (cells: lattice y values, ascending)
 * covers a point at height `y`: some cell reaches above it and starts
 * within `reach` cells of it. A cell the point is inside counts.
 */
export function isShelteredInColumn(
  cells: readonly number[] | undefined,
  y: number,
  reach: number = SHELTER_REACH_CELLS,
): boolean {
  if (!cells) {
    return false;
  }
  for (let i = cells.length - 1; i >= 0; i--) {
    const cell_y: number = cells[i]!;
    if (cell_y + 1 <= y + SHELTER_CLEARANCE) {
      return false; // this and every cell below it lie under the point
    }
    if (cell_y < y + reach) {
      return true;
    }
  }
  return false;
}

/**
 * The height falling rain lands at over a column: the top of its highest
 * solid cell when that stands above the ground, else the ground.
 */
export function skySurfaceHeight(cells: readonly number[] | undefined, ground: number): number {
  const highest: number | undefined = cells?.[cells.length - 1];
  return highest !== undefined && highest + 1 > ground ? highest + 1 : ground;
}
