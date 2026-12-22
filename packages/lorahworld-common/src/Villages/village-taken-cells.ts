// village-taken-cells.ts
//
// How many cells of any rect are taken by something already, in four
// lookups: a summed-area table over a village's ground, for weighing
// thousands of places for a building. Pure.

import type { IVillageRect } from "./village-rect";

/** Counts the cells taken in the rect (clipped to `limit`) whose corners are given. */
export type TTakenCellCounter = (min_x: number, min_z: number, max_x: number, max_z: number) => number;

export function takenCellCounter(limit: IVillageRect, taken: readonly IVillageRect[]): TTakenCellCounter {
  const width = limit.max_x - limit.min_x + 2;
  const height = limit.max_z - limit.min_z + 2;
  const sums = new Int32Array(width * height);
  for (const rect of taken) {
    const from = Math.max(rect.min_x, limit.min_x) - limit.min_x + 1;
    const to = Math.min(rect.max_x, limit.max_x) - limit.min_x + 2;
    for (let z = Math.max(rect.min_z, limit.min_z); z <= Math.min(rect.max_z, limit.max_z); z++) {
      const row = (z - limit.min_z + 1) * width;
      sums.fill(1, row + from, row + Math.max(from, to));
    }
  }
  for (let j = 1; j < height; j++) {
    let row_sum = 0;
    for (let at = j * width + 1; at < (j + 1) * width; at++) {
      row_sum += sums[at]!;
      sums[at] = row_sum + sums[at - width]!;
    }
  }
  return (min_x, min_z, max_x, max_z) => {
    const x0 = Math.max(min_x, limit.min_x) - limit.min_x;
    const top = (Math.max(min_z, limit.min_z) - limit.min_z) * width;
    const x1 = Math.min(max_x, limit.max_x) - limit.min_x + 1;
    const bottom = (Math.min(max_z, limit.max_z) - limit.min_z + 1) * width;
    return sums[bottom + x1]! - sums[top + x1]! - sums[bottom + x0]! + sums[top + x0]!;
  };
}
