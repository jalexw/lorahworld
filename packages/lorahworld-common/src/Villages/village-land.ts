// village-land.ts
//
// The land a rolled village is judged on. Rolling land can be shaped: it
// is sketched over the whole footprint, and takes a village where all of
// it is high enough, gentle from one sample to the next, and rises no
// further than the village can follow. Terraced land cannot: it takes one
// only where every chunk under it is level at one height. Pure.

import type { ICastleSiteChunk, TCastleSiteGround } from "@/Structures/castle/castle-site";
import type { IVillageSite } from "@/Structures/StructureType";
import {
  sketchVillageGround,
  villageSketchHeightAt,
  villageSketchRelief,
  type IVillageGroundSketch,
} from "./village-ground-sketch";
import type { IVillageRect } from "./village-rect";

/** The land a planner looks over for a village, as heights it can sample anywhere. */
export interface IVillageRollingLand {
  readonly kind: "rolling";
  /** Whether any of a village may stand in a chunk at all. */
  isBuildable(chunk_x: number, chunk_y: number): boolean;
  /**
   * The ground's height at a world point with a village of this footprint
   * (in world cells) on it, before the village shapes it.
   */
  heightAt(x: number, z: number, footprint: IVillageRect): number;
  /** The lowest its ground may lie. */
  readonly min_height: number;
  /** The most its land may rise from its lowest to its highest... */
  readonly max_rise: number;
  /** ...and from one sample of its sketch to the next. */
  readonly max_step_rise: number;
}

/** Land that cannot be shaped: a village stands on it only where every chunk is level at one height. */
export interface IVillageTerracedLand {
  readonly kind: "terraced";
  readonly chunk: TCastleSiteGround;
}

export type TVillageLand = IVillageRollingLand | IVillageTerracedLand;

/** The land's level under a village's square: its mean over the square, to a whole block. */
function squareLevel(sketch: IVillageGroundSketch, square: IVillageRect): number {
  let total = 0;
  let samples = 0;
  for (let z = square.min_z; z <= square.max_z + 1; z++) {
    for (let x = square.min_x; x <= square.max_x + 1; x++) {
      total += villageSketchHeightAt(sketch, x, z);
      samples++;
    }
  }
  return Math.round(total / samples) + 0;
}

/** A village's floor and sketch on rolling land, or null where it is too low, too steep or too uneven. */
export function surveyRollingLand(
  land: IVillageRollingLand,
  footprint: IVillageRect,
  square: IVillageRect,
): Pick<IVillageSite, "floor_y" | "ground"> | null {
  const ground = sketchVillageGround(footprint, (x, z) => land.heightAt(x, z, footprint));
  const { lowest, highest, steepest_step } = villageSketchRelief(ground);
  if (lowest < land.min_height || highest - lowest > land.max_rise || steepest_step > land.max_step_rise) {
    return null;
  }
  return { floor_y: squareLevel(ground, square), ground };
}

/** Every chunk a rect of world cells reaches into. */
export function chunksUnder(rect: IVillageRect, chunk_size: number): [chunk_x: number, chunk_y: number][] {
  const chunks: [number, number][] = [];
  for (let cy = Math.floor(rect.min_z / chunk_size); cy <= Math.floor(rect.max_z / chunk_size); cy++) {
    for (let cx = Math.floor(rect.min_x / chunk_size); cx <= Math.floor(rect.max_x / chunk_size); cx++) {
      chunks.push([cx, cy]);
    }
  }
  return chunks;
}

/** A village's floor on terraced land: the level of every chunk under it, or null where they differ. */
export function surveyTerracedLand(
  land: IVillageTerracedLand,
  chunks: readonly (readonly [number, number])[],
): Pick<IVillageSite, "floor_y"> | null {
  let floor_y: number | null = null;
  for (const [cx, cy] of chunks) {
    const chunk: ICastleSiteChunk = land.chunk(cx, cy);
    floor_y ??= chunk.base_cell_y;
    if (!chunk.buildable || chunk.base_cell_y !== floor_y || chunk.top_cell_y !== floor_y) {
      return null;
    }
  }
  return floor_y === null ? null : { floor_y };
}
