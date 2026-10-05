// sweep-body.ts
//
// Moving a body along one horizontal axis without passing into anything.
//
// Every wall in the world stands on a half-lattice line
// (`BLOCK_COLLISION_GRID`): whole blocks' faces lie on the lattice, a
// stair's riser halfway across its cell, and terrain cliffs run along chunk
// borders. So instead of testing only where a move ends (which lets a fast
// body skip clean through a thin wall, and stops a slow one wherever its
// last step happened to land), the sweep walks the lines the body's leading
// edge crosses in order, tests the body just past each one, and at the
// first that is in the way stops the body flush against it — CONTACT_SKIN
// short of the face, the same distance every time, at any speed.

import {
  BLOCK_COLLISION_GRID,
  type IWorldCollision,
} from "./WorldCollision";
import type { ICollisionBox } from "./PlayerCollisionBody";
import { FOOTPRINT_INSET } from "./body-footprint";
import {
  isBodyObstructed,
  type TOverlappedBlockCells,
} from "./body-contacts";

/**
 * The gap left between a body and a wall it is stopped against. Much wider
 * than the footprint's inset, so a body at rest against a wall is never
 * counted as overlapping it, and far too thin to see.
 */
export const CONTACT_SKIN = 1e-3 as const satisfies number;

/** How far past a collision line the leading edge is tested. */
const PROBE_DEPTH: number = 2 * CONTACT_SKIN;

/** 0 = the x axis, 2 = the z axis (indices into a position). */
export type THorizontalAxis = 0 | 2;

export interface IBodyAxisSweep {
  /** Where the body ends up along the swept axis. */
  position: number;
  /** Whether something stopped it short of the full move. */
  blocked: boolean;
  /**
   * The collision line the body was stopped against, when it was stopped by
   * a wall (null when unobstructed, or blocked between lines by a steep
   * slope).
   */
  wall_line: number | null;
}

export interface IBodySweepContext {
  collision: IWorldCollision;
  body: ICollisionBox;
  feet_y: number;
  overlapped: TOverlappedBlockCells;
}

/** The index of the collision line at or below `value`. */
function lineIndex(value: number): number {
  return Math.floor(value / BLOCK_COLLISION_GRID);
}

/** The position of a collision line. */
function linePosition(index: number): number {
  return index * BLOCK_COLLISION_GRID;
}

/** Whether the body would be in the way of something at (x, z). */
export function isObstructedAt(
  context: IBodySweepContext,
  x: number,
  z: number,
): boolean {
  return isBodyObstructed(
    context.collision,
    x,
    z,
    context.feet_y,
    context.body,
    context.overlapped,
  );
}

/** The body's position with the swept axis set to `along`. */
function probeAt(
  context: IBodySweepContext,
  axis: THorizontalAxis,
  x: number,
  z: number,
  along: number,
): boolean {
  return axis === 0
    ? isObstructedAt(context, along, z)
    : isObstructedAt(context, x, along);
}

/** Whether the body is in the way just past a collision line it reaches. */
export function isObstructedPastLine(
  context: IBodySweepContext,
  axis: THorizontalAxis,
  x: number,
  z: number,
  line: number,
  direction: 1 | -1,
): boolean {
  const lead: number = line + direction * PROBE_DEPTH;
  return probeAt(context, axis, x, z, lead - direction * context.body.radius);
}

/**
 * Move the body at (x, z) by `delta` along `axis`, stopping flush against
 * the first wall in the way.
 */
export function sweepBodyAlongAxis(
  context: IBodySweepContext,
  axis: THorizontalAxis,
  x: number,
  z: number,
  delta: number,
): IBodyAxisSweep {
  const from: number = axis === 0 ? x : z;
  if (delta === 0 || !Number.isFinite(delta)) {
    return { position: from, blocked: false, wall_line: null };
  }
  const to: number = from + delta;
  const direction: 1 | -1 = delta > 0 ? 1 : -1;
  const radius: number = context.body.radius;
  const lead_from: number = from + direction * radius;
  const lead_to: number = to + direction * radius;

  const stopAgainst = (line: number): IBodyAxisSweep => {
    const contact: number = line - direction * (CONTACT_SKIN + radius);
    // Already within the skin of the wall: stay put rather than back off
    const position: number =
      direction > 0 ? Math.max(from, contact) : Math.min(from, contact);
    return { position, blocked: true, wall_line: line };
  };

  if (direction > 0) {
    for (
      let index = lineIndex(lead_from - FOOTPRINT_INSET) + 1;
      linePosition(index) < lead_to - FOOTPRINT_INSET;
      index++
    ) {
      const line: number = linePosition(index);
      if (isObstructedPastLine(context, axis, x, z, line, direction)) {
        return stopAgainst(line);
      }
    }
  } else {
    for (
      let index = lineIndex(lead_from + FOOTPRINT_INSET);
      linePosition(index) > lead_to + FOOTPRINT_INSET;
      index--
    ) {
      const line: number = linePosition(index);
      if (isObstructedPastLine(context, axis, x, z, line, direction)) {
        return stopAgainst(line);
      }
    }
  }

  // No wall on a collision line; a slope too steep to climb can still rise
  // mid-cell, so the destination itself gets the final say
  if (probeAt(context, axis, x, z, to)) {
    return { position: from, blocked: true, wall_line: null };
  }
  return { position: to, blocked: false, wall_line: null };
}
