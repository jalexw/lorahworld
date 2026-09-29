// move-body.ts
//
// A body's horizontal move for one step: swept along x, then along z (so a
// body pushing diagonally into a wall slides along it), with corner sliding
// to ease it through openings it is slightly misaligned with.

import { blockCellMinCorner, worldToBlockCellCoordinate } from "@/Blocks/Block";
import { FOOTPRINT_INSET } from "./body-footprint";
import {
  CONTACT_SKIN,
  isObstructedPastLine,
  sweepBodyAlongAxis,
  type IBodySweepContext,
  type THorizontalAxis,
} from "./sweep-body";

/**
 * How far a body stopped by the edge of a wall is slid sideways to clear
 * it, when that is all that stands between it and an opening. A player
 * walking at a one-block doorway up to this far off its centre line is
 * eased into it instead of stopping dead on the door frame; a flat wall
 * never slides anyone.
 */
export const CORNER_SLIDE_DISTANCE = 0.2 as const satisfies number;

/**
 * Sideways motion (as a fraction of the motion into the wall) the player is
 * allowed to be steering against a corner slide. Walking roughly straight
 * at an opening slides; strafing deliberately away from it does not.
 */
const CORNER_SLIDE_MAX_OPPOSING_RATIO = 0.5;

export interface IBodyHorizontalMove {
  x: number;
  z: number;
  /** Whether a wall stopped the body along x (its velocity there dies). */
  stopped_x: boolean;
  /** Whether a wall stopped the body along z (its velocity there dies). */
  stopped_z: boolean;
}

/**
 * The sideways step (along the axis other than `axis`) that eases a body
 * stopped against `wall_line` around the wall's edge, or 0 when sliding
 * would not get it past (or is not wanted).
 */
export function cornerSlideStep(
  context: IBodySweepContext,
  axis: THorizontalAxis,
  x: number,
  z: number,
  delta: number,
  sideways_delta: number,
  wall_line: number,
): number {
  const radius: number = context.body.radius;
  const across: number = axis === 0 ? z : x;
  const low: number = across - radius;
  const high: number = across + radius;
  const low_cell: number = worldToBlockCellCoordinate(low + FOOTPRINT_INSET);
  const high_cell: number = worldToBlockCellCoordinate(high - FOOTPRINT_INSET);
  if (low_cell === high_cell) {
    return 0; // within one column: whatever stopped it spans the footprint
  }
  const candidates: number[] = [
    // Slide up until the low edge clears the line above it...
    blockCellMinCorner(low_cell + 1) - low + CONTACT_SKIN,
    // ...or down until the high edge clears the line below it
    blockCellMinCorner(high_cell) - high - CONTACT_SKIN,
  ]
    .filter(
      (slide: number): boolean =>
        Math.abs(slide) <= CORNER_SLIDE_DISTANCE &&
        !(
          slide * sideways_delta < 0 &&
          Math.abs(sideways_delta) >
            Math.abs(delta) * CORNER_SLIDE_MAX_OPPOSING_RATIO
        ),
    )
    .sort((a, b) => Math.abs(a) - Math.abs(b));
  const direction: 1 | -1 = delta > 0 ? 1 : -1;
  const sideways_axis: THorizontalAxis = axis === 0 ? 2 : 0;
  for (const slide of candidates) {
    // The sideways move itself must be clear...
    if (sweepBodyAlongAxis(context, sideways_axis, x, z, slide).blocked) {
      continue;
    }
    // ...and must actually clear the wall
    const slid_x: number = axis === 0 ? x : x + slide;
    const slid_z: number = axis === 0 ? z + slide : z;
    if (isObstructedPastLine(context, axis, slid_x, slid_z, wall_line, direction)) {
      continue;
    }
    // No faster than the body was moving into the wall
    return Math.sign(slide) * Math.min(Math.abs(slide), Math.abs(delta));
  }
  return 0;
}

/** Move a body at (x, z) by (dx, dz) through the world. */
export function moveBodyHorizontally(
  context: IBodySweepContext,
  x: number,
  z: number,
  dx: number,
  dz: number,
): IBodyHorizontalMove {
  let stopped_x: boolean = false;
  let stopped_z: boolean = false;

  const along_x = sweepBodyAlongAxis(context, 0, x, z, dx);
  x = along_x.position;
  if (along_x.blocked) {
    const slide: number =
      along_x.wall_line === null
        ? 0
        : cornerSlideStep(context, 0, x, z, dx, dz, along_x.wall_line);
    if (slide !== 0) {
      z += slide;
    } else {
      stopped_x = true;
    }
  }

  const along_z = sweepBodyAlongAxis(context, 2, x, z, dz);
  z = along_z.position;
  if (along_z.blocked) {
    const slide: number =
      along_z.wall_line === null
        ? 0
        : cornerSlideStep(context, 2, x, z, dz, dx, along_z.wall_line);
    if (slide !== 0) {
      x += slide;
    } else {
      stopped_z = true;
    }
  }

  return { x, z, stopped_x, stopped_z };
}
