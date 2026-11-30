// water-surface-raycast.ts
//
// Where a sight line first meets open water's surface, if it does before
// it runs into the ground or a solid block: what an angler is aiming at.
// Walked every quarter block along the ray, then narrowed down to the
// surface between the last sample above it and the first below. Pure.

import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { isPointInsideSolid } from "@/physics/collision/point-queries";

type TVector3 = readonly [number, number, number];

/** How far apart the ray is sampled. */
const RAY_STEP = 0.25;

/** Halvings narrowing the crossing down (a quarter block to well under a hundredth). */
const REFINE_STEPS = 6;

function pointAt(origin: TVector3, direction: TVector3, t: number): [number, number, number] {
  return [origin[0] + direction[0] * t, origin[1] + direction[1] * t, origin[2] + direction[2] * t];
}

function isUnderWater(collision: IWorldCollision, point: TVector3): boolean {
  const level: number | null = collision.sampleWaterLevel?.(point[0], point[2]) ?? null;
  return level !== null && point[1] <= level;
}

/**
 * The point on open water's surface a ray from `origin` along the unit
 * `direction` meets within `max_distance`, or null when it meets the
 * ground, a block or nothing first (or starts under the water).
 */
export function raycastWaterSurface(
  collision: IWorldCollision,
  origin: TVector3,
  direction: TVector3,
  max_distance: number,
): [number, number, number] | null {
  if (!collision.sampleWaterLevel || isUnderWater(collision, origin)) {
    return null;
  }
  const steps: number = Math.ceil(Math.max(0, max_distance) / RAY_STEP);
  let previous = 0;
  for (let i = 1; i <= steps; i++) {
    const t: number = Math.min(i * RAY_STEP, max_distance);
    const point = pointAt(origin, direction, t);
    if (isUnderWater(collision, point)) {
      // Narrow the crossing down between the last sample above the water
      let above: number = previous;
      let below: number = t;
      for (let n = 0; n < REFINE_STEPS; n++) {
        const middle: number = (above + below) / 2;
        if (isUnderWater(collision, pointAt(origin, direction, middle))) {
          below = middle;
        } else {
          above = middle;
        }
      }
      const hit = pointAt(origin, direction, below);
      const level: number | null = collision.sampleWaterLevel(hit[0], hit[2]);
      return level === null ? null : [hit[0], level, hit[2]];
    }
    if (isPointInsideSolid(collision, point[0], point[1], point[2])) {
      return null;
    }
    previous = t;
  }
  return null;
}
