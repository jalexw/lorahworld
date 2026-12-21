// village-streets.ts
//
// The main roads of a village — each leaving the middle of a side of its
// square and rolling its own length — and what any of its streets (main
// roads and lanes alike) is about: the axis it runs along, which way, where
// it starts and ends, and the cells along its edges. Pure, with its
// randomness injected.

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageRoad } from "./VillageLayout";
import type { IVillageSpec } from "./VillageSpec";
import type { IVillageRect } from "./village-rect";

/** The four ways a street can run. */
export const villageRoadDirections = ["north", "east", "south", "west"] as const;
export type TVillageRoadDirection = (typeof villageRoadDirections)[number];

/** The axis a direction runs along, and which way along it. */
export function directionAxis(direction: TVillageRoadDirection): { axis: "x" | "z"; step: 1 | -1 } {
  return {
    axis: direction === "north" || direction === "south" ? "z" : "x",
    step: direction === "north" || direction === "west" ? -1 : 1,
  };
}

/** The rect covering `along` (either way round) by `across` when a street runs along an axis. */
export function axisRect(
  axis: "x" | "z",
  along: readonly [number, number],
  across: readonly [number, number],
): IVillageRect {
  const [a0, a1] = [Math.min(...along), Math.max(...along)];
  const [c0, c1] = [Math.min(...across), Math.max(...across)];
  return axis === "x"
    ? { min_x: a0, max_x: a1, min_z: c0, max_z: c1 }
    : { min_x: c0, max_x: c1, min_z: a0, max_z: a1 };
}

/** A street's run: its axis, which way it goes, where it starts and ends, and its two sides' last cells. */
export interface IVillageStreetRun {
  readonly axis: "x" | "z";
  readonly step: 1 | -1;
  /** Along its axis: its first cell and its last. */
  readonly start: number;
  readonly end: number;
  /** Across it: its lowest cell and its highest. */
  readonly low: number;
  readonly high: number;
}

export function villageStreetRun({ direction, rect }: Pick<IVillageRoad, "direction" | "rect">): IVillageStreetRun {
  const { axis, step } = directionAxis(direction);
  const [min, max, low, high] =
    axis === "x"
      ? [rect.min_x, rect.max_x, rect.min_z, rect.max_z]
      : [rect.min_z, rect.max_z, rect.min_x, rect.max_x];
  return { axis, step, start: step > 0 ? min : max, end: step > 0 ? max : min, low, high };
}

/** The main roads: some of the four, each reaching its own share of the extent. */
export function rollVillageRoads(spec: IVillageSpec, extent: number, random: TSeededRandom): IVillageRoad[] {
  const count = integerInRange(spec.roads, random());
  const pool: TVillageRoadDirection[] = [...villageRoadDirections];
  while (pool.length > count) {
    pool.splice(Math.floor(random() * pool.length), 1);
  }
  const h = spec.square_half_size;
  const w = spec.road_half_width;
  const [min, max] = spec.road_reach;
  return pool.map((direction) => {
    const { axis, step } = directionAxis(direction);
    const reach = Math.max(h + 2, Math.round(extent * (min + random() * (max - min))));
    return {
      kind: "main",
      direction,
      rect: axisRect(axis, [step * (h + 1), step * reach], [-w, w]),
      joined: false,
    };
  });
}
