// point-queries.ts
//
// The world at a single point, for what moves through it without a
// player's body: mobs (which walk on a point), projectiles, dropped items
// and a mob's line of sight. Unlike the heightfield view (the top of
// everything over a point, `createWorldCollisionHeightSampler`), these see
// under overhangs — a mob walks through a gate beneath the wall walk over
// it, an arrow flies down a tunnel, a drop lands on the floor under it
// rather than on the roof above.
//
// Over a point the solid blocks are a stack of spans — a whole cell's, or
// the part of a stair over that spot — merged where they touch; the terrain
// is solid all the way down from its surface.

import {
  BLOCK_SIZE,
  blockCellMinCorner,
  worldToBlockCellCoordinate,
} from "@/Blocks/Block";
import type { IWorldCollision } from "./WorldCollision";
import { cellBoxBottom, cellBoxTop, cellBoxes } from "./cell-boxes";

/** Slack on height comparisons, so float error never decides a contact. */
const HEIGHT_EPSILON = 1e-6;

/** The solid blocks' spans over (x, z), merged and ascending: [bottom, top, bottom, top, …]. */
export function solidSpansAt(collision: IWorldCollision, x: number, z: number): number[] {
  const cell_x: number = worldToBlockCellCoordinate(x);
  const cell_z: number = worldToBlockCellCoordinate(z);
  const cells = collision.solidBlockCellsInColumn(cell_x, cell_z);
  if (!cells) {
    return [];
  }
  const fx: number = (x - blockCellMinCorner(cell_x)) / BLOCK_SIZE;
  const fz: number = (z - blockCellMinCorner(cell_z)) / BLOCK_SIZE;
  const spans: [number, number][] = [];
  for (const cell of cells) {
    for (const box of cellBoxes(cell)) {
      if (cell.boxes && (fx < box.min_x || fx >= box.max_x || fz < box.min_z || fz >= box.max_z)) {
        continue;
      }
      spans.push([cellBoxBottom(cell, box), cellBoxTop(cell, box)]);
    }
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged: number[] = [];
  for (const [bottom, top] of spans) {
    const last: number = merged.length - 1;
    if (last > 0 && bottom <= merged[last]! + HEIGHT_EPSILON) {
      merged[last] = Math.max(merged[last]!, top);
    } else {
      merged.push(bottom, top);
    }
  }
  return merged;
}

/** Whether (x, y, z) lies inside the terrain or a solid block. */
export function isPointInsideSolid(
  collision: IWorldCollision,
  x: number,
  y: number,
  z: number,
): boolean {
  if (y < collision.sampleTerrainHeight(x, z) - HEIGHT_EPSILON) {
    return true;
  }
  const spans: number[] = solidSpansAt(collision, x, z);
  for (let i = 0; i < spans.length; i += 2) {
    if (spans[i]! <= y && y < spans[i + 1]!) {
      return true;
    }
  }
  return false;
}

/**
 * The floor under a point: the highest of the terrain and the solid tops
 * over (x, z) no higher than `from_y`.
 */
export function floorHeightBelow(
  collision: IWorldCollision,
  x: number,
  z: number,
  from_y: number,
): number {
  let floor: number = collision.sampleTerrainHeight(x, z);
  const spans: number[] = solidSpansAt(collision, x, z);
  for (let i = 1; i < spans.length; i += 2) {
    if (spans[i]! <= from_y + HEIGHT_EPSILON) {
      floor = Math.max(floor, spans[i]!);
    }
  }
  return floor;
}

/**
 * How high the open space over (x, z) reaches from `from_y`: the bottom of
 * the first solid span above it (`from_y` itself when it is inside one), or
 * Infinity under open sky.
 */
export function ceilingHeightAbove(
  collision: IWorldCollision,
  x: number,
  z: number,
  from_y: number,
): number {
  const spans: number[] = solidSpansAt(collision, x, z);
  for (let i = 0; i < spans.length; i += 2) {
    if (spans[i + 1]! > from_y + HEIGHT_EPSILON) {
      return Math.max(spans[i]!, from_y);
    }
  }
  return Infinity;
}

/** How finely a path is walked for what it runs into (world units). */
const SEGMENT_SAMPLE_SPACING = 0.25;

export interface ISegmentSolidEntry {
  /** How far along the path (0 to 1) it is first inside something solid. */
  readonly entry: number;
  /** The last point before that still in the open (0 when it starts inside). */
  readonly clear: number;
}

/**
 * Where a straight path from → to first passes into the terrain or a solid
 * block, walked every quarter block — or null when it stays in the open.
 */
export function segmentSolidEntry(
  collision: IWorldCollision,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): ISegmentSolidEntry | null {
  const length: number = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const samples: number = Math.max(1, Math.ceil(length / SEGMENT_SAMPLE_SPACING));
  let clear = 0;
  for (let i = 0; i <= samples; i++) {
    const t: number = i / samples;
    if (
      isPointInsideSolid(
        collision,
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
        from[2] + (to[2] - from[2]) * t,
      )
    ) {
      return { entry: t, clear };
    }
    clear = t;
  }
  return null;
}
