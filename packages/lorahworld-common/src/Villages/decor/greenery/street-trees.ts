// street-trees.ts
//
// The trees along a main road, on the verge either side by turns and clear
// of every door, lamp post and gate; and those at the corners and
// along the sides of the square, each with a seat round its trunk.

import { BLOCK_FACINGS, blockFacingStep } from "@/Blocks/block-facing";
import { integerInRange } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { TVillageCell } from "../../VillageLayout";
import type { TVillageRange } from "../../VillageSpec";
import { villageStreetRun } from "../../village-streets";
import { shuffled } from "../shuffled";
import { isBeforeStall } from "../streets/stall-fronts";
import type { IVillageDecorContext } from "../VillageDecor";
import { plantVillageTree } from "./village-trees";

/** Where a street tree may stand instead when its own place is taken: this many cells along. */
const TREE_SHIFTS = [0, 1, -1, 2, -2, 3] as const satisfies readonly number[];
/** The cells between the edge of the square and the trunk of a tree at its corner. */
const CORNER_INSET = 2 as const satisfies number;
/** How far along the square's side the next place for a tree lies: past a stall. */
const TREE_STRIDE = 6 as const satisfies number;

/** Whether something already stands within a cell of this one. */
function isCrowded({ usageAt }: IVillageDecorContext, x: number, z: number): boolean {
  return [-1, 0, 1].some((dx) => [-1, 0, 1].some((dz) => usageAt(x + dx, z + dz) === "decor"));
}

export function plantStreetTrees(context: IVillageDecorContext, spacing: number): void {
  const { plan, isBeforeDoor, isNearVillager } = context;
  const { street_trees } = plan.style.palette.streets;
  for (const road of plan.roads) {
    if (road.kind !== "main") {
      continue;
    }
    const { axis, step, start, end, low, high } = villageStreetRun(road);
    const length = Math.abs(end - start) + 1;
    [low - 1, high + 1].forEach((across, side) => {
      for (let out = 2 + (side * spacing) / 2; out < length; out += spacing) {
        for (const shift of TREE_SHIFTS) {
          const along = start + step * Math.round(out + shift);
          const [x, z] = axis === "x" ? [along, across] : [across, along];
          if (
            !isCrowded(context, x, z) &&
            !isBeforeDoor(x, z) &&
            !isNearVillager(x, z) &&
            plantVillageTree(context, street_trees, x, z)
          ) {
            break;
          }
        }
      }
    });
  }
}

export function plantSquareTrees(context: IVillageDecorContext, count: TVillageRange): void {
  const { spec, plan, random, usageAt, isNearVillager, isBeforeDoor, put } = context;
  const { square_trees, bench } = plan.style.palette.streets;
  const { min_x, min_z, max_x, max_z } = plan.square;
  const [west, east, north, south] = [min_x + CORNER_INSET, max_x - CORNER_INSET, min_z + CORNER_INSET, max_z - CORNER_INSET];
  const corners: TVillageCell[] = [[west, north], [east, north], [west, south], [east, south]];
  // Where stalls have the corners, a little way along from them, off the ways across the square
  const across = min_x + CORNER_INSET + TREE_STRIDE;
  const along_sides: TVillageCell[] =
    Math.abs(across) > spec.road_half_width + 2
      ? [across, -across].flatMap((at): TVillageCell[] => [[at, north], [at, south], [west, at], [east, at]])
      : [];
  let left = integerInRange(count, random());
  for (const [x, z] of [...shuffled(corners, random), ...shuffled(along_sides, random)]) {
    if (left <= 0) {
      return;
    }
    if (usageAt(x, z) !== "square" || isNearVillager(x, z, 2) || isBeforeDoor(x, z) || isBeforeStall(plan, x, z) || !plantVillageTree(context, square_trees, x, z)) {
      continue;
    }
    left--;
    for (const facing of BLOCK_FACINGS) {
      const [dx, dz] = blockFacingStep(facing);
      if (usageAt(x + dx, z + dz) === "square" && !isBeforeStall(plan, x + dx, z + dz)) {
        put({ block_type: bench, x: x + dx, z: z + dz, dy: 0, facing, rest_x: x, rest_z: z });
      }
    }
  }
}
