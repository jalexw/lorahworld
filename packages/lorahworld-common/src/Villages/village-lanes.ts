// village-lanes.ts
//
// The lanes of a village: side streets leaving a main road (or another
// lane) at a right angle, so the quarters between the main roads fill with
// houses. Each is rolled in the quarter with the fewest so far, off either
// side of a street there, far enough from the square and from any street
// beside it that a lot fits between; it runs until its rolled length is up
// or it meets another street — and one that would stop just short of a
// street is carried on to join it. Pure, with its randomness injected.

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageRoad } from "./VillageLayout";
import type { IVillageLaneSpec } from "./VillageSpec";
import { rectContains, rectsOverlap, type IVillageRect } from "./village-rect";
import { axisRect, directionAxis, villageStreetRun, type TVillageRoadDirection } from "./village-streets";

/** What the lanes are laid among. */
export interface IVillageLaneContext {
  readonly spec: IVillageLaneSpec;
  readonly square: IVillageRect;
  /** The main roads. */
  readonly roads: readonly IVillageRoad[];
  /** The ground no lane may cross: the trails'. */
  readonly closed: readonly IVillageRect[];
  readonly limit: IVillageRect;
  readonly random: TSeededRandom;
}

/** How many places are tried for each lane. */
const LANE_TRIES = 40 as const satisfies number;
/** A lane ending within this many cells of a street ahead is carried on to it. */
const LANE_JOIN_REACH = 9 as const satisfies number;

/** The quarter of the village (0-3) a rect lies in, by its middle. */
function quarterOf(rect: IVillageRect): number {
  return (rect.min_x + rect.max_x > 0 ? 1 : 0) + (rect.min_z + rect.max_z > 0 ? 2 : 0);
}

/** A lane off a street, or null when there is no room for one at that offset. */
function laneOff(
  context: IVillageLaneContext,
  streets: readonly IVillageRoad[],
  parent: IVillageRoad,
  side: 1 | -1,
  offset: number,
  length: number,
): IVillageRoad | null {
  const { spec, square, limit, closed } = context;
  const run = villageStreetRun(parent);
  const axis = run.axis === "x" ? "z" : "x";
  const direction: TVillageRoadDirection = axis === "x" ? (side > 0 ? "east" : "west") : side > 0 ? "south" : "north";
  const near = side > 0 ? run.high + 1 : run.low - 1;
  const across = [offset, offset + spec.width - 1] as const;
  const upTo = (cells: number): IVillageRect => axisRect(axis, [near, near + side * (cells - 1)], across);
  /** Whether the lane would run too close beside the square or another street, or over a trail. */
  const isCrowded = (rect: IVillageRect): boolean => {
    const beside = axis === "x" ? { x: 0, z: spec.spacing } : { x: spec.spacing, z: 0 };
    const room: IVillageRect = {
      min_x: rect.min_x - beside.x,
      max_x: rect.max_x + beside.x,
      min_z: rect.min_z - beside.z,
      max_z: rect.max_z + beside.z,
    };
    return (
      rectsOverlap(square, room) ||
      closed.some((other) => rectsOverlap(other, rect, 1)) ||
      streets.some((street) => directionAxis(street.direction).axis === axis && rectsOverlap(street.rect, room))
    );
  };
  if (isCrowded(upTo(1))) {
    return null;
  }
  // Walk out until the length is up, or a street is met (looking a little past the end for one to join)
  let cells = 0;
  let joined = false;
  for (let ahead = 1; ahead <= length + LANE_JOIN_REACH && !joined; ahead++) {
    const rect = upTo(ahead);
    if (streets.some((street) => street !== parent && rectsOverlap(street.rect, rect))) {
      cells = ahead - 1;
      joined = true;
    } else if (ahead <= length && rectContains(limit, rect)) {
      cells = ahead;
    }
  }
  const rect = upTo(cells);
  return cells < spec.length[0] || isCrowded(rect) ? null : { kind: "lane", direction, rect, joined };
}

/** Lay the village's lanes. */
export function rollVillageLanes(context: IVillageLaneContext): IVillageRoad[] {
  const { spec, random } = context;
  const count = integerInRange(spec.count, random());
  const lanes: IVillageRoad[] = [];
  const inQuarter = [0, 0, 0, 0];
  for (let i = 0; i < count; i++) {
    let best: IVillageRoad | null = null;
    for (let attempt = 0; attempt < LANE_TRIES; attempt++) {
      const streets = [...context.roads, ...lanes];
      const parent = streets[Math.floor(random() * streets.length)]!;
      const side = random() < 0.5 ? 1 : -1;
      const run = villageStreetRun(parent);
      const offset = integerInRange(
        [Math.min(run.start, run.end), Math.max(run.start, run.end) - spec.width + 1],
        random(),
      );
      const lane = laneOff(context, streets, parent, side, offset, integerInRange(spec.length, random()));
      if (lane && (!best || inQuarter[quarterOf(lane.rect)]! < inQuarter[quarterOf(best.rect)]!)) {
        best = lane;
      }
    }
    if (!best) {
      break;
    }
    inQuarter[quarterOf(best.rect)]! += 1;
    lanes.push(best);
  }
  return lanes;
}
