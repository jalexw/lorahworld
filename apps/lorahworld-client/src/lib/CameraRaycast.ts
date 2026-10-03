// CameraRaycast.ts
//
// The ray casts behind the camera's collision (see CameraCollision.ts):
// how far a ray gets before it enters a solid block cell or dips beneath
// the terrain. Pure math over injected lookups, like `block-raycast.ts` —
// which marches in small fixed steps to find the block the crosshair is on;
// these walk the voxel grid exactly instead, as the camera traces its boom
// every frame and the boom can be forty blocks long.

import type { TGroundHeightSampler } from "@lorahworld/common/TerrainGeometry";

/** What the camera can bump into. */
export interface ICameraCollisionWorld {
  /** Whether the lattice cell (x, y, z) holds a solid block. */
  isSolidBlockAt: (x: number, y: number, z: number) => boolean;
  /** Terrain surface height at (x, z); omit to collide with blocks only. */
  sampleTerrainHeight?: TGroundHeightSampler;
}

export type Vec3 = readonly [number, number, number];

/** Terrain is marched in steps this long, then the crossing refined. */
const TERRAIN_MARCH_STEP = 0.2;
const TERRAIN_REFINE_ITERATIONS = 6;

/**
 * Distance along a unit ray to the first solid block cell it enters, or
 * null if it enters none within `max_distance`. A voxel walk (every cell
 * the ray crosses, in order), so nothing is skipped however long the boom.
 * The cell the ray starts in never counts: a ray from inside a block (the
 * offset rays of a bundle can start in one) runs out of it rather than
 * stopping dead.
 */
export function traceSolidBlocks(
  origin: Vec3,
  direction: Vec3,
  max_distance: number,
  isSolidBlockAt: ICameraCollisionWorld["isSolidBlockAt"],
): number | null {
  const cell: [number, number, number] = [
    Math.floor(origin[0]),
    Math.floor(origin[1]),
    Math.floor(origin[2]),
  ];
  const step: [number, number, number] = [0, 0, 0];
  const tDelta: [number, number, number] = [Infinity, Infinity, Infinity];
  const tMax: [number, number, number] = [Infinity, Infinity, Infinity];
  for (let axis = 0; axis < 3; axis++) {
    const d: number = direction[axis]!;
    if (d > 0) {
      step[axis] = 1;
      tDelta[axis] = 1 / d;
      tMax[axis] = (cell[axis]! + 1 - origin[axis]!) / d;
    } else if (d < 0) {
      step[axis] = -1;
      tDelta[axis] = -1 / d;
      tMax[axis] = (cell[axis]! - origin[axis]!) / d;
    }
  }
  for (;;) {
    const axis: number =
      tMax[0] <= tMax[1] && tMax[0] <= tMax[2] ? 0 : tMax[1] <= tMax[2] ? 1 : 2;
    const t: number = tMax[axis]!;
    if (!(t <= max_distance)) {
      return null;
    }
    cell[axis] = cell[axis]! + step[axis]!;
    tMax[axis] = t + tDelta[axis]!;
    if (isSolidBlockAt(cell[0], cell[1], cell[2])) {
      return t;
    }
  }
}

/**
 * Distance along a unit ray to where it first dips beneath the terrain
 * surface, or null if it stays above it within `max_distance`. A ray that
 * starts underground only counts a crossing after it has come up for air.
 */
export function traceTerrain(
  origin: Vec3,
  direction: Vec3,
  max_distance: number,
  sampleTerrainHeight: TGroundHeightSampler,
): number | null {
  const isBelow = (t: number): boolean =>
    origin[1] + direction[1] * t <
    sampleTerrainHeight(origin[0] + direction[0] * t, origin[2] + direction[2] * t);
  let wasAbove: boolean = !isBelow(0);
  let previous = 0;
  for (let t = TERRAIN_MARCH_STEP; previous < max_distance; t += TERRAIN_MARCH_STEP) {
    const at: number = Math.min(t, max_distance);
    const below: boolean = isBelow(at);
    if (below && wasAbove) {
      // Narrow the crossing down between the last point above and this one
      let above: number = previous;
      let under: number = at;
      for (let i = 0; i < TERRAIN_REFINE_ITERATIONS; i++) {
        const middle: number = (above + under) / 2;
        if (isBelow(middle)) {
          under = middle;
        } else {
          above = middle;
        }
      }
      return above;
    }
    wasAbove = !below;
    previous = at;
  }
  return null;
}

/** Distance along a unit ray to the first block or terrain in the way, or null. */
export function castCameraRay(
  origin: Vec3,
  direction: Vec3,
  max_distance: number,
  world: ICameraCollisionWorld,
): number | null {
  const block: number | null = traceSolidBlocks(
    origin,
    direction,
    max_distance,
    world.isSolidBlockAt,
  );
  const terrain: number | null = world.sampleTerrainHeight
    ? traceTerrain(origin, direction, block ?? max_distance, world.sampleTerrainHeight)
    : null;
  if (block === null) {
    return terrain;
  }
  return terrain === null ? block : Math.min(block, terrain);
}

