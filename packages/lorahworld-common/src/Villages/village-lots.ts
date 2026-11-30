// village-lots.ts
//
// Filling a frontage with buildings: walking its lots out from the square,
// each building set with its front on the frontage's line and a gap of a
// cell or more before the next; a building that would stand in the road,
// the square, the next building or past the village's edge is passed over
// for another that fits, or the walk moves on a cell. Pure, with its
// randomness injected.

import type { PrefabId } from "@/Prefabs/PrefabType";
import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { villageBuildingRect, type IVillageBuilding } from "./village-building";
import type { IVillageFrontage } from "./village-frontages";
import { rectContains, rectsOverlap, type IVillageRect } from "./village-rect";

/** What a frontage is filled against: the village so far, and where to pick buildings from. */
export interface IVillageLotContext {
  readonly random: TSeededRandom;
  /** The village's edge: nothing stands outside it. */
  readonly limit: IVillageRect;
  /** The square and the roads: no building stands in them. */
  readonly open_ground: readonly IVillageRect[];
  /** What has been built so far (added to as lots are filled). */
  readonly buildings: IVillageBuilding[];
  /** The landmarks still to be built (taken from as they are). */
  readonly landmarks: PrefabId[];
  /** Rolls an ordinary lot's building. */
  readonly rollBuilding: () => PrefabId;
  /** The most buildings the village raises. */
  readonly max_buildings: number;
}

/** How many times a frontage re-rolls a building that has no room left before it ends. */
const LOT_REROLLS = 3 as const satisfies number;

/** A building of this prefab set on the frontage with the lot starting at `cursor`. */
function setOnFrontage(prefab_id: PrefabId, frontage: IVillageFrontage, cursor: number): IVillageBuilding {
  const rel = villageBuildingRect({ prefab_id, x: 0, z: 0, rotation: frontage.rotation });
  const increasing = frontage.to >= frontage.from;
  const [min_along, max_along] = frontage.axis === "x" ? [rel.min_x, rel.max_x] : [rel.min_z, rel.max_z];
  const along = increasing ? cursor - min_along : cursor - max_along;
  const cross_offset =
    frontage.rotation === 0 ? rel.max_z : frontage.rotation === 2 ? rel.min_z : frontage.rotation === 1 ? rel.min_x : rel.max_x;
  const cross = frontage.front - cross_offset;
  return frontage.axis === "x"
    ? { prefab_id, x: along, z: cross, rotation: frontage.rotation }
    : { prefab_id, x: cross, z: along, rotation: frontage.rotation };
}

/** Whether a building fits: `ok`, `blocked` (by the road, the square or a building), or `no_room` left before the frontage's end. */
function fit(
  context: IVillageLotContext,
  frontage: IVillageFrontage,
  building: IVillageBuilding,
): "ok" | "blocked" | "no_room" {
  const rect = villageBuildingRect(building);
  const [lo, hi] = frontage.axis === "x" ? [rect.min_x, rect.max_x] : [rect.min_z, rect.max_z];
  const [a, b] = [Math.min(frontage.from, frontage.to), Math.max(frontage.from, frontage.to)];
  const door = frontage.axis === "x" ? building.x : building.z;
  if (
    lo < a ||
    hi > b ||
    !rectContains(context.limit, rect) ||
    (frontage.doors !== undefined && (door < frontage.doors[0] || door > frontage.doors[1]))
  ) {
    return "no_room";
  }
  if (
    context.open_ground.some((open) => rectsOverlap(open, rect)) ||
    context.buildings.some((built) => rectsOverlap(villageBuildingRect(built), rect, 1))
  ) {
    return "blocked";
  }
  return "ok";
}

/**
 * Fill one frontage, lot by lot, until it (or the village's quota) runs
 * out. Each lot keeps the building rolled for it (a landmark still to be
 * built first) until it fits, the walk moving on a cell at a time past
 * whatever is in the way; one with no room left before the end is rolled
 * again a few times — something smaller may still fit — and then the
 * frontage is done.
 */
export function fillVillageFrontage(context: IVillageLotContext, frontage: IVillageFrontage): void {
  const step = frontage.to >= frontage.from ? 1 : -1;
  let cursor = frontage.from;
  let pending: PrefabId | null = null;
  let rerolls = 0;
  while ((cursor - frontage.to) * step <= 0 && context.buildings.length < context.max_buildings) {
    pending ??= context.landmarks[0] ?? context.rollBuilding();
    const building = setOnFrontage(pending, frontage, cursor);
    const result = fit(context, frontage, building);
    if (result === "blocked") {
      cursor += step;
      continue;
    }
    if (result === "no_room") {
      if (rerolls >= LOT_REROLLS) {
        return;
      }
      rerolls += 1;
      pending = context.rollBuilding();
      continue;
    }
    context.buildings.push(building);
    if (context.landmarks[0] === building.prefab_id) {
      context.landmarks.shift();
    }
    pending = null;
    rerolls = 0;
    const rect = villageBuildingRect(building);
    const far = frontage.axis === "x" ? (step > 0 ? rect.max_x : rect.min_x) : step > 0 ? rect.max_z : rect.min_z;
    cursor = far + step * (2 + Math.floor(context.random() * 2));
  }
}
