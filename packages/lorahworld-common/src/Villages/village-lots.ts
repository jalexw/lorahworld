// village-lots.ts
//
// Setting buildings on lots along a village's frontages. Its landmarks come
// first, each on one of the nearest lots of its zones it fits; then every
// frontage is filled from the square out, always the lot nearest the centre
// next, so the village grows outward and its quota runs out at its edge.
// How far apart the lots lie and how far back from the street is the
// zone's. A building fits where it keeps a cell clear of every street and
// every other building, and off every footpath. Pure, with its randomness
// injected.

import type { PrefabId } from "@/Prefabs/PrefabType";
import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot, TVillageCell } from "./VillageLayout";
import type { IVillageLandmark, IVillageZoneSpec } from "./VillageSpec";
import { villageBuildingRect, villageDoorstep } from "./village-building";
import type { IVillageFrontage } from "./village-frontages";
import { rectContains, rectContainsCell, rectsOverlap, type IVillageRect } from "./village-rect";

/** What the frontages are filled against: the village so far, and where to pick buildings from. */
export interface IVillageLotContext {
  readonly random: TSeededRandom;
  /** The village's edge: nothing stands outside it. */
  readonly limit: IVillageRect;
  /** The square, the streets and the trails: every building keeps a cell clear of them. */
  readonly open_ground: readonly IVillageRect[];
  /** What has been built so far (added to as lots are filled). */
  readonly buildings: IVillageLot[];
  zoneAt(x: number, z: number): IVillageZoneSpec;
  /** Rolls an ordinary lot's building; null when nothing is left to build there. */
  rollBuilding(zone: IVillageZoneSpec): PrefabId | null;
  /** The most buildings the village raises. */
  readonly max_buildings: number;
}

/** How many buildings are tried on a lot before it moves on a cell. */
const LOT_ROLLS = 3 as const satisfies number;
/** A landmark takes one of this many of the nearest lots that will have it. */
const LANDMARK_CHOICES = 3 as const satisfies number;

/** The point of the street or square's edge a lot starting at `cursor` lies on. */
function frontagePoint(frontage: IVillageFrontage, cursor: number): TVillageCell {
  return frontage.axis === "x" ? [cursor, frontage.front] : [frontage.front, cursor];
}

/** A building of this prefab set on the frontage with its lot starting at `cursor`, `setback` cells further back. */
function setOnFrontage(
  prefab_id: PrefabId,
  frontage: IVillageFrontage,
  cursor: number,
  setback: number,
  zone: IVillageZoneSpec["zone"],
): IVillageLot {
  const { axis, rotation } = frontage;
  const rel = villageBuildingRect({ prefab_id, x: 0, z: 0, rotation });
  const [min_along, max_along] = axis === "x" ? [rel.min_x, rel.max_x] : [rel.min_z, rel.max_z];
  const along = frontage.to >= frontage.from ? cursor - min_along : cursor - max_along;
  const front_edge = [rel.max_z, rel.min_x, rel.min_z, rel.max_x][rotation]!;
  // Facing south or east, further back is a lower coordinate
  const back = rotation === 0 || rotation === 3 ? -setback : setback;
  const cross = frontage.front - front_edge + back;
  const building = { prefab_id, x: axis === "x" ? along : cross, z: axis === "x" ? cross : along, rotation };
  const step = villageDoorstep(building);
  const path: TVillageCell[] = Array.from({ length: setback + 1 }, (_, out) => [
    step.x + step.dx * out,
    step.z + step.dz * out,
  ]);
  return { ...building, kind: "frontage", zone, setback, path };
}

/** Whether a building's door opens onto its frontage, and it keeps clear of everything built. */
function fits(context: IVillageLotContext, frontage: IVillageFrontage, lot: IVillageLot): boolean {
  const rect = villageBuildingRect(lot);
  const door = frontage.axis === "x" ? lot.x : lot.z;
  return (
    door >= frontage.doors[0] &&
    door <= frontage.doors[1] &&
    rectContains(context.limit, rect) &&
    !context.open_ground.some((open) => rectsOverlap(open, rect, 1)) &&
    !context.buildings.some((other) => {
      const built = villageBuildingRect(other);
      return (
        rectsOverlap(built, rect, 1) ||
        other.path.some(([x, z]) => rectContainsCell(rect, x, z)) ||
        lot.path.some(([x, z]) => rectContainsCell(built, x, z))
      );
    })
  );
}

/** Build a landmark on one of the nearest lots of its zones, or of any zone when none of those will have it. */
export function placeVillageLandmark(
  context: IVillageLotContext,
  frontages: readonly IVillageFrontage[],
  landmark: IVillageLandmark,
): boolean {
  const sites: { lot: IVillageLot; distance: number; preferred: boolean }[] = [];
  for (const frontage of frontages) {
    const step = frontage.to >= frontage.from ? 1 : -1;
    let found_any = false;
    for (let cursor = frontage.from; (frontage.to - cursor) * step >= 0; cursor += step) {
      const [x, z] = frontagePoint(frontage, cursor);
      const zone = context.zoneAt(x, z);
      const preferred = landmark.zones?.includes(zone.zone) ?? true;
      if (!preferred && found_any) {
        continue;
      }
      const lot = setOnFrontage(landmark.prefab_id, frontage, cursor, zone.setback[0], zone.zone);
      if (fits(context, frontage, lot)) {
        sites.push({ lot, distance: Math.hypot(x, z), preferred });
        found_any = true;
        if (preferred) {
          break;
        }
      }
    }
  }
  const wanted = sites.some((site) => site.preferred) ? sites.filter((site) => site.preferred) : sites;
  const nearest = wanted.sort((a, b) => a.distance - b.distance).slice(0, LANDMARK_CHOICES);
  const site = nearest[Math.floor(context.random() * nearest.length)];
  if (!site) {
    return false;
  }
  context.buildings.push(site.lot);
  return true;
}

/** Build on the lot starting at `cursor`, if one of the buildings rolled for it fits; where the next lot starts. */
function fillLot(context: IVillageLotContext, frontage: IVillageFrontage, cursor: number): number {
  const step = frontage.to >= frontage.from ? 1 : -1;
  const [x, z] = frontagePoint(frontage, cursor);
  const zone = context.zoneAt(x, z);
  for (let roll = 0; roll < LOT_ROLLS; roll++) {
    const prefab_id = context.rollBuilding(zone);
    if (!prefab_id) {
      break;
    }
    const setback = integerInRange(zone.setback, context.random());
    const lot = setOnFrontage(prefab_id, frontage, cursor, setback, zone.zone);
    if (fits(context, frontage, lot)) {
      context.buildings.push(lot);
      const rect = villageBuildingRect(lot);
      const far =
        frontage.axis === "x" ? (step > 0 ? rect.max_x : rect.min_x) : step > 0 ? rect.max_z : rect.min_z;
      return far + step * (integerInRange(zone.lot_gap, context.random()) + 1);
    }
  }
  return cursor + step;
}

/** Fill every frontage, the lot nearest the centre first, until they (or the village's quota) run out. */
export function fillVillageFrontages(context: IVillageLotContext, frontages: readonly IVillageFrontage[]): void {
  const distance = (frontage: IVillageFrontage, cursor: number) => Math.hypot(...frontagePoint(frontage, cursor));
  const open = frontages.map((frontage) => ({
    frontage,
    cursor: frontage.from,
    distance: distance(frontage, frontage.from),
  }));
  while (open.length > 0 && context.buildings.length < context.max_buildings) {
    const next = open.reduce((nearest, line) => (line.distance < nearest.distance ? line : nearest));
    next.cursor = fillLot(context, next.frontage, next.cursor);
    next.distance = distance(next.frontage, next.cursor);
    const step = next.frontage.to >= next.frontage.from ? 1 : -1;
    if ((next.frontage.to - next.cursor) * step < 0) {
      open.splice(open.indexOf(next), 1);
    }
  }
}
