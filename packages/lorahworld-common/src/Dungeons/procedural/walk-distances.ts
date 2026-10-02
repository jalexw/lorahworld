// walk-distances.ts
//
// How far every floor tile of a dungeon map is from a starting tile on
// foot (4-connected steps over floor) — how a procedural dungeon picks the
// room deepest inside it for its exit, and how the tests check that every
// floor tile can be reached from the entry.

import type { DungeonTile } from "../DungeonLayout";

/** Steps from `start` to each tile (index `row * width + col`); -1 unreachable. */
export function walkDistancesFrom(
  grid: { readonly width: number; readonly depth: number; readonly walls: Uint8Array },
  start: DungeonTile,
): Int32Array {
  const distances = new Int32Array(grid.width * grid.depth).fill(-1);
  const index = (col: number, row: number): number => row * grid.width + col;
  const isFloor = (col: number, row: number): boolean =>
    col >= 0 &&
    row >= 0 &&
    col < grid.width &&
    row < grid.depth &&
    grid.walls[index(col, row)] === 0;
  if (!isFloor(start[0], start[1])) {
    return distances;
  }
  const queue: number[] = [index(start[0], start[1])];
  distances[queue[0]!] = 0;
  for (let head = 0; head < queue.length; head++) {
    const current: number = queue[head]!;
    const col: number = current % grid.width;
    const row: number = Math.floor(current / grid.width);
    const steps: number = distances[current]! + 1;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc: number = col + dc;
      const nr: number = row + dr;
      if (isFloor(nc, nr) && distances[index(nc, nr)] === -1) {
        distances[index(nc, nr)] = steps;
        queue.push(index(nc, nr));
      }
    }
  }
  return distances;
}
