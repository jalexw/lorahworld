// village-elevation-field.ts
//
// The heights of a village's ground, vertex by vertex: flat on its pads at
// their levels, the land between them bent to meet them over a few cells,
// and no steeper than VILLAGE_GROUND_MAX_SLOPE but in a gap a single cell
// wide between two houses a level apart. Worked out over the
// whole footprint at once, in whole hundredths of a block — what a tile
// stores — so the slope holds exactly on the generated ground. Pure.

import type { IVillageRect } from "./village-rect";
import { cellRectGap, VILLAGE_GROUND_MAX_SLOPE, type IVillageLevelledPad } from "./village-elevation-levels";

/** How many cells beyond a pad the land is drawn towards its level. */
export const VILLAGE_PAD_BLEND = 4 as const satisfies number;

/** Heights are worked out in these parts of a block (see `HEIGHTFIELD_HEIGHT_DECIMALS`). */
const UNITS = 100 as const satisfies number;
const SLOPE_UNITS: number = VILLAGE_GROUND_MAX_SLOPE * UNITS;

/** The heights at every vertex of a rect of cells, min .. max + 1 either way. */
export interface IVillageHeightGrid {
  readonly min_x: number;
  readonly min_z: number;
  readonly columns: number;
  readonly rows: number;
  /** Row-major. */
  readonly heights: Float64Array;
}

/**
 * Lower every height to at most its neighbours' (diagonal ones included)
 * plus `slope` — in two sweeps, which is exact for steps of one size.
 */
export function limitRise(heights: Float64Array, columns: number, rows: number, slope: number): Float64Array {
  const out = Float64Array.from(heights);
  const pull = (x: number, z: number, from_x: number, from_z: number): void => {
    if (from_x >= 0 && from_x < columns && from_z >= 0 && from_z < rows) {
      const most = out[from_z * columns + from_x]! + slope;
      if (out[z * columns + x]! > most) {
        out[z * columns + x] = most;
      }
    }
  };
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < columns; x++) {
      pull(x, z, x - 1, z);
      pull(x, z, x - 1, z - 1);
      pull(x, z, x, z - 1);
      pull(x, z, x + 1, z - 1);
    }
  }
  for (let z = rows - 1; z >= 0; z--) {
    for (let x = columns - 1; x >= 0; x--) {
      pull(x, z, x + 1, z);
      pull(x, z, x + 1, z + 1);
      pull(x, z, x, z + 1);
      pull(x, z, x - 1, z + 1);
    }
  }
  return out;
}

/** `limitRise` the other way up: raise every height to at least its neighbours' less `slope`. */
function limitFall(heights: Float64Array, columns: number, rows: number, slope: number): Float64Array {
  return limitRise(heights.map((height) => -height), columns, rows, slope).map((height) => -height);
}

/** Visit the grid's vertices of a rect of cells grown by `margin`. */
function forEachVertex(
  grid: Omit<IVillageHeightGrid, "heights">,
  rect: IVillageRect,
  margin: number,
  visit: (index: number, x: number, z: number) => void,
): void {
  const last_x = Math.min(rect.max_x + 1 + margin, grid.min_x + grid.columns - 1);
  const last_z = Math.min(rect.max_z + 1 + margin, grid.min_z + grid.rows - 1);
  for (let z = Math.max(rect.min_z - margin, grid.min_z); z <= last_z; z++) {
    for (let x = Math.max(rect.min_x - margin, grid.min_x); x <= last_x; x++) {
      visit((z - grid.min_z) * grid.columns + (x - grid.min_x), x, z);
    }
  }
}

/** How many vertices (x, z) lies outside a rect of cells, a diagonal step counting one. */
function vertexGap(rect: IVillageRect, x: number, z: number): number {
  return Math.max(rect.min_x - x, x - (rect.max_x + 1), rect.min_z - z, z - (rect.max_z + 1), 0);
}

/**
 * The vertices held at a pad's level (NaN elsewhere): every core's, and of
 * its margin those with room left to climb to each neighbouring pad.
 */
function heldHeights(grid: Omit<IVillageHeightGrid, "heights">, pads: readonly IVillageLevelledPad[]): Float64Array {
  const held = new Float64Array(grid.columns * grid.rows).fill(Number.NaN);
  for (const pad of pads) {
    const rivals = pads.filter(
      (other) =>
        other.level !== pad.level &&
        cellRectGap(pad.rect, other.rect) * VILLAGE_GROUND_MAX_SLOPE < Math.abs(other.level - pad.level),
    );
    forEachVertex(grid, pad.rect, 0, (index, x, z) => {
      const has_room = rivals.every(
        (other) => vertexGap(other.rect, x, z) * VILLAGE_GROUND_MAX_SLOPE >= Math.abs(other.level - pad.level),
      );
      if (has_room || pad.core.some((rect) => vertexGap(rect, x, z) === 0)) {
        held[index] = pad.level * UNITS;
      }
    });
  }
  return held;
}

/** The land at every vertex, drawn towards the level of the pads within VILLAGE_PAD_BLEND of it. */
function bentLand(
  grid: Omit<IVillageHeightGrid, "heights">,
  pads: readonly IVillageLevelledPad[],
  landAt: (x: number, z: number) => number,
): Float64Array {
  const size = grid.columns * grid.rows;
  const total = new Float64Array(size);
  const levels = new Float64Array(size);
  const strongest = new Float64Array(size);
  for (const pad of pads) {
    forEachVertex(grid, pad.rect, VILLAGE_PAD_BLEND, (index, x, z) => {
      const t = 1 - vertexGap(pad.rect, x, z) / (VILLAGE_PAD_BLEND + 1);
      const weight = t * t * (3 - 2 * t);
      total[index]! += weight;
      levels[index]! += weight * pad.level;
      strongest[index] = Math.max(strongest[index]!, weight);
    });
  }
  return total.map((weight, index) => {
    const land = landAt(grid.min_x + (index % grid.columns), grid.min_z + Math.floor(index / grid.columns));
    const height = weight > 0 ? land + (levels[index]! / weight - land) * strongest[index]! : land;
    return Math.round(height * UNITS);
  });
}

/** The ground of a village over the cells of `rect`, from its levelled pads and the land. */
export function villageHeightGrid(
  rect: IVillageRect,
  pads: readonly IVillageLevelledPad[],
  landAt: (x: number, z: number) => number,
): IVillageHeightGrid {
  const columns = rect.max_x - rect.min_x + 2;
  const rows = rect.max_z - rect.min_z + 2;
  const grid = { min_x: rect.min_x, min_z: rect.min_z, columns, rows };
  const held = heldHeights(grid, pads);
  // The highest and the lowest the ground may be and still reach every held vertex
  const ceiling = limitRise(held.map((height) => (Number.isNaN(height) ? Infinity : height)), columns, rows, SLOPE_UNITS);
  const floor = limitFall(held.map((height) => (Number.isNaN(height) ? -Infinity : height)), columns, rows, SLOPE_UNITS);
  const reachable = bentLand(grid, pads, landAt).map((height, index) =>
    Number.isNaN(held[index]!) ? Math.min(Math.max(height, floor[index]!), ceiling[index]!) : held[index]!,
  );
  // Halfway between cutting the steep ground down and filling it up: both
  // keep to the slope, and meet every held vertex with room for it, so
  // their middle does
  const cut = limitRise(reachable, columns, rows, SLOPE_UNITS);
  const filled = limitFall(reachable, columns, rows, SLOPE_UNITS);
  const heights = cut.map((height, index) => {
    const ground = Number.isNaN(held[index]!) ? Math.floor((height + filled[index]!) / 2) : held[index]!;
    return (ground + 0) / UNITS;
  });
  return { ...grid, heights };
}
