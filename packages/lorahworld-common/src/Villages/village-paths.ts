// village-paths.ts
//
// The way on foot from anywhere in a village to its nearest street, trail
// or the square, round its buildings: a map of how many steps away each
// cell is, walked back down to lay a footpath. Pure.

import type { TVillageCell } from "./VillageLayout";
import { rectContainsCell, type IVillageRect } from "./village-rect";

const UNREACHED = -1 as const satisfies number;
const CLOSED = -2 as const satisfies number;

export interface IVillageWays {
  /**
   * Every cell a footpath may set out from, nearest the open ground first —
   * the cells along its edge, no steps away, before all — until `visit`
   * says to stop (returns false).
   */
  eachStart(visit: (x: number, z: number, steps: number) => boolean): void;
  /** The cells from this one (included) to the last before the open ground, in order, keeping to `heading` while it leads there. */
  pathFrom(x: number, z: number, heading: readonly [number, number]): TVillageCell[];
}

/**
 * The ways over `limit` to the `open` ground (rects and single cells),
 * round the `closed` ground.
 */
export function villageWays(
  limit: IVillageRect,
  open: readonly IVillageRect[],
  open_cells: readonly TVillageCell[],
  closed: readonly IVillageRect[],
): IVillageWays {
  // Laid out with a closed cell all round, so a step never leaves the grid
  const width = limit.max_x - limit.min_x + 3;
  const height = limit.max_z - limit.min_z + 3;
  const distances = new Int16Array(width * height).fill(CLOSED);
  const indexOf = (x: number, z: number): number => (z - limit.min_z + 1) * width + x - limit.min_x + 1;
  const fill = (rect: IVillageRect, value: number): void => {
    for (let z = Math.max(rect.min_z, limit.min_z); z <= Math.min(rect.max_z, limit.max_z); z++) {
      const row = indexOf(0, z);
      distances.fill(value, row + Math.max(rect.min_x, limit.min_x), row + Math.min(rect.max_x, limit.max_x) + 1);
    }
  };
  fill(limit, UNREACHED);
  closed.forEach((rect) => fill(rect, CLOSED));
  open.forEach((rect) => fill(rect, 0));
  open_cells.forEach(([x, z]) => {
    distances[indexOf(x, z)] = 0;
  });
  const queue = new Int32Array(width * height);
  let filled = 0;
  distances.forEach((distance, index) => {
    if (distance === 0) {
      queue[filled++] = index;
    }
  });
  const steps = [width, 1, -width, -1];
  for (let next = 0; next < filled; next++) {
    const index = queue[next]!;
    for (const step of steps) {
      if (distances[index + step] === UNREACHED) {
        distances[index + step] = distances[index]! + 1;
        queue[filled++] = index + step;
      }
    }
  }
  const distanceAt = (x: number, z: number): number =>
    rectContainsCell(limit, x, z) ? distances[indexOf(x, z)]! : CLOSED;
  return {
    eachStart(visit) {
      for (let next = 0; next < filled; next++) {
        const index = queue[next]!;
        const steps_away = distances[index]!;
        // Inside the open ground nothing sets out
        if (steps_away === 0 && steps.every((step) => distances[index + step] === 0)) {
          continue;
        }
        const row = Math.floor(index / width);
        if (!visit(index - row * width + limit.min_x - 1, row + limit.min_z - 1, steps_away)) {
          return;
        }
      }
    },
    pathFrom(from_x, from_z, heading) {
      const path: TVillageCell[] = [];
      let [x, z] = [from_x, from_z];
      let step = heading;
      while (distanceAt(x, z) > 0) {
        path.push([x, z]);
        const nearer = distanceAt(x, z) - 1;
        const leads = ([dx, dz]: readonly [number, number]): boolean => distanceAt(x + dx, z + dz) === nearer;
        step = leads(step) ? step : ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).find(leads)!;
        x += step[0];
        z += step[1];
      }
      return path;
    },
  };
}
