// village-trails.ts
//
// Where a main road ends, a dirt track carries on a little way towards the
// wilds: as wide as the road at first, narrowing to a single cell as it
// wanders, then breaking up into patches — so a village is not cut off
// square at its edge. Pure, with its randomness injected.

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageRoad, IVillageTrail, TVillageCell } from "./VillageLayout";
import type { IVillageSpec } from "./VillageSpec";
import { rectContainsCell, rectUnion, type IVillageRect } from "./village-rect";
import { villageStreetRun } from "./village-streets";

/** The share of a trail that is unbroken. */
const UNBROKEN_SHARE = 0.6 as const satisfies number;
/** The chance the trail's middle line shifts a cell aside at each step. */
const WANDER_CHANCE = 0.3 as const satisfies number;

function trailOf(
  road: IVillageRoad,
  length: number,
  limit: IVillageRect,
  random: TSeededRandom,
): IVillageTrail | null {
  const run = villageStreetRun(road);
  const width = run.high - run.low + 1;
  const cells: TVillageCell[] = [];
  const patches: TVillageCell[] = [];
  let low = run.low;
  let across = width;
  for (let out = 1; out <= length; out++) {
    // Narrows by a cell on one side at a time, down to one by the end of its unbroken part
    const target = Math.max(1, Math.round(width * (1 - out / (length * UNBROKEN_SHARE))));
    while (across > target) {
      across -= 1;
      low += random() < 0.5 ? 1 : 0;
    }
    if (across < width && random() < WANDER_CHANCE) {
      low += random() < 0.5 ? 1 : -1;
    }
    const share = out / length;
    for (let c = low; c < low + across; c++) {
      const along = run.end + run.step * out;
      const [x, z] = run.axis === "x" ? [along, c] : [c, along];
      if (!rectContainsCell(limit, x, z)) {
        continue;
      }
      if (share <= UNBROKEN_SHARE) {
        cells.push([x, z]);
      } else if (random() < 1.4 * (1 - share) + 0.2) {
        patches.push([x, z]);
      }
    }
  }
  if (cells.length === 0) {
    return null;
  }
  const rect = rectUnion([...cells, ...patches].map(([x, z]) => ({ min_x: x, max_x: x, min_z: z, max_z: z })));
  return { direction: road.direction, cells, patches, rect };
}

/** The trail past the end of each main road, held inside `limit` (none where the road ends at it). */
export function rollVillageTrails(
  spec: IVillageSpec,
  roads: readonly IVillageRoad[],
  limit: IVillageRect,
  random: TSeededRandom,
): IVillageTrail[] {
  return roads
    .map((road) => trailOf(road, integerInRange(spec.trail_length, random()), limit, random))
    .filter((trail) => trail !== null);
}
