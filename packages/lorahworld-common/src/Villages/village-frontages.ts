// village-frontages.ts
//
// Where a village's buildings stand: along frontages — the edges of its
// square and both sides of each road — each a line the buildings' fronts
// keep to (one cell back from the road or the square), facing it, their
// lots running away from the square. Pure.

import type { PrefabRotation } from "@/Prefabs/PrefabType";

/** The four ways a road can leave the square. */
export const villageRoadDirections = ["north", "east", "south", "west"] as const;
export type TVillageRoadDirection = (typeof villageRoadDirections)[number];

/** A line of lots: buildings in a row, their fronts on one line, facing it. */
export interface IVillageFrontage {
  /** The axis the lots run along. */
  readonly axis: "x" | "z";
  /** The lots run from `from` towards `to` (either way). */
  readonly from: number;
  readonly to: number;
  /** The cross coordinate the buildings' claimed cells end at, on their front's side. */
  readonly front: number;
  /** Which way the buildings face (their fronts towards the line's road or square). */
  readonly rotation: PrefabRotation;
  /**
   * Where along the line a building's door (its anchor) may stand: a
   * square's edge reaches past its corners for room, but every door opens
   * onto the square itself.
   */
  readonly doors?: readonly [min: number, max: number];
}

/** The frontages round a square of half size `h`, reaching `reach` cells along each side. */
export function squareFrontages(h: number, reach: number): IVillageFrontage[] {
  const front = h + 2;
  const doors = [-h, h] as const;
  const runs = (axis: "x" | "z", line: number, rotation: PrefabRotation): IVillageFrontage[] => [
    { axis, from: -1, to: -reach, front: line, rotation, doors },
    { axis, from: 1, to: reach, front: line, rotation, doors },
  ];
  return [
    ...runs("x", -front, 0), // north of the square, facing south
    ...runs("z", front, 1), // east of it, facing west
    ...runs("x", front, 2), // south of it, facing north
    ...runs("z", -front, 3), // west of it, facing east
  ];
}

/**
 * The frontages either side of a road leaving a square of half size `h`
 * (`w` cells either side of its middle line) and running out to `extent`.
 */
export function roadFrontages(
  direction: TVillageRoadDirection,
  h: number,
  w: number,
  extent: number,
): IVillageFrontage[] {
  const start = h + 2;
  const front = w + 2;
  switch (direction) {
    case "north":
      return [
        { axis: "z", from: -start, to: -extent, front: -front, rotation: 3 },
        { axis: "z", from: -start, to: -extent, front, rotation: 1 },
      ];
    case "south":
      return [
        { axis: "z", from: start, to: extent, front: -front, rotation: 3 },
        { axis: "z", from: start, to: extent, front, rotation: 1 },
      ];
    case "east":
      return [
        { axis: "x", from: start, to: extent, front: -front, rotation: 0 },
        { axis: "x", from: start, to: extent, front, rotation: 2 },
      ];
    case "west":
      return [
        { axis: "x", from: -start, to: -extent, front: -front, rotation: 0 },
        { axis: "x", from: -start, to: -extent, front, rotation: 2 },
      ];
  }
}

/** A road's cells, from the square's edge out to `extent`. */
export function roadRect(direction: TVillageRoadDirection, h: number, w: number, extent: number) {
  switch (direction) {
    case "north":
      return { min_x: -w, max_x: w, min_z: -extent, max_z: -h - 1 };
    case "south":
      return { min_x: -w, max_x: w, min_z: h + 1, max_z: extent };
    case "east":
      return { min_x: h + 1, max_x: extent, min_z: -w, max_z: w };
    case "west":
      return { min_x: -extent, max_x: -h - 1, min_z: -w, max_z: w };
  }
}
