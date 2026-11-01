// valley-surface.ts
//
// What the vale's ground is made of, column by column, beyond its grass: the
// dirt road, gravel underfoot in the village square and before the rift,
// and snow on the peaks beyond the rim. (Steep columns are drawn as bare
// rock by the renderer on its own, and the pond's shore as sand.)

import type { TerrainType } from "@/Terrain";
import {
  VALLEY_RIFT_PLAZA,
  VALLEY_RIM_HEIGHT,
  VALLEY_ROAD_HALF_WIDTH,
  VALLEY_ROADS,
  VALLEY_SQUARE,
  VALLEY_TERRACE,
} from "./valley-plan";

/** How far above the rim the snow lies. */
export const VALLEY_SNOW_ABOVE_RIM = 9 as const satisfies number;

function distanceToSegment(
  x: number,
  z: number,
  [ax, az]: readonly [number, number],
  [bx, bz]: readonly [number, number],
): number {
  const dx: number = bx - ax;
  const dz: number = bz - az;
  const length_sq: number = dx * dx + dz * dz;
  const t: number = length_sq === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / length_sq));
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}

/** Whether a block column lies on the road. */
export function isValleyRoadCell(cell_x: number, cell_z: number): boolean {
  const x: number = cell_x + 0.5;
  const z: number = cell_z + 0.5;
  if (
    cell_x >= VALLEY_TERRACE.min_x &&
    cell_x <= VALLEY_TERRACE.max_x &&
    cell_z >= VALLEY_TERRACE.min_z &&
    cell_z <= VALLEY_TERRACE.max_z
  ) {
    return false;
  }
  return VALLEY_ROADS.some((road) =>
    road.slice(1).some((point, i) => distanceToSegment(x, z, road[i]!, point) <= VALLEY_ROAD_HALF_WIDTH),
  );
}

/**
 * The ground of a block column when it is not the valley's grass (null): the
 * road, the gravel of the square and the rift's plaza, the snow on the
 * peaks (judged on the column's highest ground).
 */
export function valleySurfaceAt(cell_x: number, cell_z: number, ground_max: number): TerrainType | null {
  if (ground_max > VALLEY_RIM_HEIGHT + VALLEY_SNOW_ABOVE_RIM) {
    return "SNOW";
  }
  const x: number = cell_x + 0.5;
  const z: number = cell_z + 0.5;
  for (const plaza of [VALLEY_SQUARE, VALLEY_RIFT_PLAZA]) {
    if (Math.hypot(x - plaza.x, z - plaza.z) <= plaza.radius - 0.5) {
      return "GRAVEL";
    }
  }
  return isValleyRoadCell(cell_x, cell_z) ? "DIRT" : null;
}
