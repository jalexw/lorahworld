// village-frontages.ts
//
// Where a village's buildings stand: along frontages — the edges of its
// square, both sides of each street and the end of a lane that meets no
// other — each a line the buildings' fronts keep to (one cell back from the
// street or the square, or further where a zone sets them back), facing it,
// their lots running away from the square. Pure.

import type { PrefabRotation } from "@/Prefabs/PrefabType";
import type { IVillageRoad } from "./VillageLayout";
import { villageStreetRun } from "./village-streets";

/** A line of lots: buildings in a row, their fronts on one line, facing it. */
export interface IVillageFrontage {
  /** The axis the lots run along. */
  readonly axis: "x" | "z";
  /** The lots run from `from` towards `to` (either way). */
  readonly from: number;
  readonly to: number;
  /** The cross coordinate the buildings' claimed cells end at, on their front's side. */
  readonly front: number;
  /** Which way the buildings face (their fronts towards the line's street or square). */
  readonly rotation: PrefabRotation;
  /**
   * Where along the line a building's door (its anchor) may stand: the
   * building may reach past a street's end or a square's corner, but every
   * door opens onto it.
   */
  readonly doors: readonly [min: number, max: number];
}

/** The frontages round a square of half size `h`. */
export function squareFrontages(h: number): IVillageFrontage[] {
  const front = h + 2;
  const runs = (axis: "x" | "z", line: number, rotation: PrefabRotation): IVillageFrontage[] => [
    { axis, from: -1, to: -h, front: line, rotation, doors: [-h, h] },
    { axis, from: 1, to: h, front: line, rotation, doors: [-h, h] },
  ];
  return [
    ...runs("x", -front, 0), // north of the square, facing south
    ...runs("z", front, 1), // east of it, facing west
    ...runs("x", front, 2), // south of it, facing north
    ...runs("z", -front, 3), // west of it, facing east
  ];
}

/** The frontages of a street: either side of it, and across its end where it meets no other. */
export function streetFrontages(road: IVillageRoad): IVillageFrontage[] {
  const { axis, step, start, end, low, high } = villageStreetRun(road);
  const doors = [Math.min(start, end), Math.max(start, end)] as const;
  const sides: IVillageFrontage[] = [
    { axis, from: start, to: end, front: low - 2, rotation: axis === "x" ? 0 : 3, doors },
    { axis, from: start, to: end, front: high + 2, rotation: axis === "x" ? 2 : 1, doors },
  ];
  if (road.kind !== "lane" || road.joined) {
    return sides;
  }
  // A house closing the lane's end, looking back along it
  const rotation: PrefabRotation = axis === "x" ? (step > 0 ? 1 : 3) : step > 0 ? 2 : 0;
  const reach = 8;
  return [
    ...sides,
    { axis: axis === "x" ? "z" : "x", from: low - reach, to: high, front: end + 2 * step, rotation, doors: [low, high] },
  ];
}
