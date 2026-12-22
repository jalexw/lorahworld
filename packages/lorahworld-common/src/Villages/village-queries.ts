// village-queries.ts
//
// What a decor author asks of a planned village: the lot a building stands
// on, the street nearest a cell, whether a cell lies at a street's edge,
// before a door or beside a villager. Pure in the plan; a decor pass finds
// them on its context (`decor/`).

import type { IVillageLot, IVillagePlan, IVillageRoad } from "./VillageLayout";
import { villageBuildingRect, villageDoorstep, type IVillageBuilding } from "./village-building";
import { rectContainsCell, type IVillageRect } from "./village-rect";

/**
 * A lot's ground: the building's claimed cells, the level cell round them,
 * and before it all the ground out to its street (its front yard, `setback`
 * cells deep past the level one).
 */
export function villageLotRect(lot: IVillageLot): IVillageRect {
  const rect = villageBuildingRect(lot);
  const { dx, dz } = villageDoorstep(lot);
  return {
    min_x: rect.min_x - 1 - (dx < 0 ? lot.setback : 0),
    max_x: rect.max_x + 1 + (dx > 0 ? lot.setback : 0),
    min_z: rect.min_z - 1 - (dz < 0 ? lot.setback : 0),
    max_z: rect.max_z + 1 + (dz > 0 ? lot.setback : 0),
  };
}

/** How many cells a cell lies from a rect, the longer way of the two (0 inside it). */
export function cellDistanceToRect(rect: IVillageRect, x: number, z: number): number {
  return Math.max(rect.min_x - x, x - rect.max_x, rect.min_z - z, z - rect.max_z, 0);
}

/** The street nearest a cell, and how many cells away it is. */
export function nearestVillageRoad(
  plan: Pick<IVillagePlan, "roads">,
  x: number,
  z: number,
): { road: IVillageRoad; distance: number } | null {
  let nearest: { road: IVillageRoad; distance: number } | null = null;
  for (const road of plan.roads) {
    const distance = cellDistanceToRect(road.rect, x, z);
    if (!nearest || distance < nearest.distance) {
      nearest = { road, distance };
    }
  }
  return nearest;
}

/** Whether a cell lies just off a street: beside one (or at its end's corner), in none, and off the square. */
export function isAtVillageRoadEdge(plan: Pick<IVillagePlan, "roads" | "square">, x: number, z: number): boolean {
  return nearestVillageRoad(plan, x, z)?.distance === 1 && !rectContainsCell(plan.square, x, z);
}

/** Whether a cell lies before a building's door: within `reach` cells of its doorstep, either way. */
export function isBeforeVillageDoor(building: IVillageBuilding, x: number, z: number, reach: number): boolean {
  const step = villageDoorstep(building);
  return Math.abs(x - step.x) <= reach && Math.abs(z - step.z) <= reach;
}

/** Whether a cell lies within `reach` cells of a villager's spot, either way. */
export function isNearVillager(plan: Pick<IVillagePlan, "residents">, x: number, z: number, reach: number): boolean {
  return plan.residents.some((post) => Math.abs(post.x - x) <= reach && Math.abs(post.z - z) <= reach);
}
