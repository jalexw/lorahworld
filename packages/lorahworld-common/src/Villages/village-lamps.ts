// village-lamps.ts
//
// The lamp posts of a village — an oak fence post with a lantern on it —
// lighting its roads at night: along each road, every so many cells, on
// alternate sides at its edge, and either side of where each leaves the
// square — never before a door (within a couple of
// cells of a building facing the road there), on a villager's spot, in a
// building, or on ground kept clear. Pure.

import type { IVillageSpec } from "./VillageSpec";
import {
  villageBuildingRect,
  villageFrontDirection,
  type IVillageBuilding,
} from "./village-building";
import type { IVillageRoad, IVillageResidentPost } from "./village-layout";
import { rectContainsCell, type IVillageRect } from "./village-rect";

/** Whether a cell stands within two cells of the line out of a building's door. */
function isBeforeDoor(building: IVillageBuilding, x: number, z: number): boolean {
  const [dx, dz] = villageFrontDirection(building.rotation);
  const rect = villageBuildingRect(building);
  if (dz !== 0) {
    const front = dz > 0 ? rect.max_z : rect.min_z;
    return Math.abs(x - building.x) <= 2 && Math.abs(z - front) <= 2;
  }
  const front = dx > 0 ? rect.max_x : rect.min_x;
  return Math.abs(z - building.z) <= 2 && Math.abs(x - front) <= 2;
}

export function villageLampPosts(
  spec: IVillageSpec,
  roads: readonly IVillageRoad[],
  buildings: readonly IVillageBuilding[],
  residents: readonly IVillageResidentPost[],
  keep_clear: readonly IVillageRect[],
): [number, number][] {
  const h = spec.square_half_size;
  const edge = spec.road_half_width + 1;
  const free = (x: number, z: number): boolean =>
    !buildings.some((building) => rectContainsCell(villageBuildingRect(building), x, z) || isBeforeDoor(building, x, z)) &&
    !residents.some((resident) => Math.abs(resident.x - x) <= 1 && Math.abs(resident.z - z) <= 1) &&
    !keep_clear.some((rect) => rectContainsCell(rect, x, z));
  const lamps: [number, number][] = [];
  // The square's corners
  for (const [x, z] of [
    [-h, -h],
    [h, -h],
    [-h, h],
    [h, h],
  ] as const) {
    if (free(x, z)) {
      lamps.push([x, z]);
    }
  }
  // Either side of each road's mouth, on the square's edge
  for (const road of roads) {
    const mouths: [number, number][] =
      road.direction === "north" || road.direction === "south"
        ? [[-edge, road.direction === "north" ? -h : h], [edge, road.direction === "north" ? -h : h]]
        : [[road.direction === "west" ? -h : h, -edge], [road.direction === "west" ? -h : h, edge]];
    for (const [x, z] of mouths) {
      if (free(x, z) && !lamps.some(([lx, lz]) => lx === x && lz === z)) {
        lamps.push([x, z]);
      }
    }
  }
  for (const road of roads) {
    const outward = road.direction === "north" || road.direction === "west" ? -1 : 1;
    const length = road.direction === "north" || road.direction === "south"
      ? road.rect.max_z - road.rect.min_z
      : road.rect.max_x - road.rect.min_x;
    let side = 1;
    for (let along = 3; along < length; along += spec.lamp_spacing) {
      const distance = outward * (h + along);
      const [x, z] =
        road.direction === "north" || road.direction === "south" ? [side * edge, distance] : [distance, side * edge];
      if (free(x, z)) {
        lamps.push([x, z]);
      }
      side = -side;
    }
  }
  return lamps;
}
