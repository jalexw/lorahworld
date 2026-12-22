// village-ground-sketch.ts
//
// The land a village stands on, as whoever planned its site sampled it: a
// coarse grid of ground heights over its footprint, carried on the site
// (`IVillageSite.ground`) so everything about the village — the level each
// building stands at, how its roads climb, the ground the generator shapes
// under it — is a pure function of its plan. A site with no sketch stands
// on ground level at its `floor_y` everywhere. Pure.

import { roundHeightfieldHeight } from "@/Terrain/heightfield/heightfield-grid";
import type { IVillageRect } from "./village-rect";

/** Ground heights sampled every `step` cells over a rect of the world. */
export interface IVillageGroundSketch {
  /** The world vertex the first sample lies at. */
  readonly origin_x: number;
  readonly origin_z: number;
  /** How many cells apart the samples lie, along x and z alike. */
  readonly step: number;
  /** Samples along x, and along z. */
  readonly columns: number;
  readonly rows: number;
  /** Row-major: sample (i, j) — at world (origin_x + i·step, origin_z + j·step) — is `heights[j·columns + i]`. */
  readonly heights: readonly number[];
}

/**
 * How many cells apart a village's land is sampled: close enough to follow
 * the hills, too far apart to keep the ground's finest ripples — so the
 * ground between the houses is the land, smoothed.
 */
export const VILLAGE_SKETCH_STEP = 4 as const satisfies number;

/** Sketch the land over a rect of world cells, its far edges included. */
export function sketchVillageGround(
  rect: IVillageRect,
  heightAt: (x: number, z: number) => number,
): IVillageGroundSketch {
  const step: number = VILLAGE_SKETCH_STEP;
  // The rect's cells span vertices min .. max + 1
  const columns: number = Math.ceil((rect.max_x + 1 - rect.min_x) / step) + 1;
  const rows: number = Math.ceil((rect.max_z + 1 - rect.min_z) / step) + 1;
  const heights: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      heights.push(roundHeightfieldHeight(heightAt(rect.min_x + i * step, rect.min_z + j * step)));
    }
  }
  return { origin_x: rect.min_x, origin_z: rect.min_z, step, columns, rows, heights };
}

/** The sketched land's height at world (x, z): bilinear between samples, its edge's beyond them. */
export function villageSketchHeightAt(sketch: IVillageGroundSketch, x: number, z: number): number {
  const { columns, rows, heights } = sketch;
  const fx = Math.min(Math.max((x - sketch.origin_x) / sketch.step, 0), columns - 1);
  const fz = Math.min(Math.max((z - sketch.origin_z) / sketch.step, 0), rows - 1);
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const east = Math.min(i + 1, columns - 1);
  const south = Math.min(j + 1, rows - 1);
  const tx = fx - i;
  const tz = fz - j;
  const near = heights[j * columns + i]! * (1 - tx) + heights[j * columns + east]! * tx;
  const far = heights[south * columns + i]! * (1 - tx) + heights[south * columns + east]! * tx;
  return near * (1 - tz) + far * tz;
}

export interface IVillageSketchRelief {
  readonly lowest: number;
  readonly highest: number;
  /** The most the land rises between one sample and the next, along x or z. */
  readonly steepest_step: number;
}

/** How high the sketched land lies, and how it rises. */
export function villageSketchRelief(sketch: IVillageGroundSketch): IVillageSketchRelief {
  const { columns, rows, heights } = sketch;
  let steepest_step = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const height = heights[j * columns + i]!;
      if (i + 1 < columns) {
        steepest_step = Math.max(steepest_step, Math.abs(heights[j * columns + i + 1]! - height));
      }
      if (j + 1 < rows) {
        steepest_step = Math.max(steepest_step, Math.abs(heights[(j + 1) * columns + i]! - height));
      }
    }
  }
  return { lowest: Math.min(...heights), highest: Math.max(...heights), steepest_step };
}
