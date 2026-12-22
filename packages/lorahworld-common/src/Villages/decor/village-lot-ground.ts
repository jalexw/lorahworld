// village-lot-ground.ts
//
// Which cells of a village belong to its lots — every building's and farm
// plot's `villageLotRect` — as one grid, for the passes that dress what
// lies between them: they stand nothing on it. Built once for a plan and
// kept for as long as the plan is. Pure.

import type { IVillagePlan } from "../VillageLayout";
import { villageLotRect } from "../village-queries";
import { rectContainsCell } from "../village-rect";

export interface IVillageLotGround {
  /** Whether a cell is part of some building's or plot's lot. */
  isLot(x: number, z: number): boolean;
  /** Whether no lot comes within `reach` cells of a cell, either way. */
  isClear(x: number, z: number, reach: number): boolean;
}

const grounds = new WeakMap<IVillagePlan, IVillageLotGround>();

function mapLotGround({ bounds, buildings, plots }: IVillagePlan): IVillageLotGround {
  const width = bounds.max_x - bounds.min_x + 1;
  const lots = new Uint8Array(width * (bounds.max_z - bounds.min_z + 1));
  for (const lot of [...buildings, ...plots]) {
    const rect = villageLotRect(lot);
    const from = Math.max(rect.min_x, bounds.min_x) - bounds.min_x;
    const to = Math.min(rect.max_x, bounds.max_x) - bounds.min_x;
    for (let z = Math.max(rect.min_z, bounds.min_z); z <= Math.min(rect.max_z, bounds.max_z); z++) {
      const row = (z - bounds.min_z) * width;
      lots.fill(1, row + from, row + to + 1);
    }
  }
  const isLot = (x: number, z: number): boolean =>
    rectContainsCell(bounds, x, z) && lots[(z - bounds.min_z) * width + x - bounds.min_x] === 1;
  return {
    isLot,
    isClear(x, z, reach) {
      for (let dz = -reach; dz <= reach; dz++) {
        for (let dx = -reach; dx <= reach; dx++) {
          if (isLot(x + dx, z + dz)) {
            return false;
          }
        }
      }
      return true;
    },
  };
}

/** The lots of a plan (cached with it). */
export function villageLotGround(plan: IVillagePlan): IVillageLotGround {
  let ground = grounds.get(plan);
  if (!ground) {
    ground = mapLotGround(plan);
    grounds.set(plan, ground);
  }
  return ground;
}
