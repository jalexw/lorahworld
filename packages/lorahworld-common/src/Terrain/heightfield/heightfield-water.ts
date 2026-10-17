// heightfield-water.ts
//
// The water over a heightfield tile. Open water is a level surface over
// wherever the ground dips beneath it: bodies wade through it and sink in
// it, standing on the bottom. Frozen water is ice at the same level, which
// is ground to stand on instead.

import type { HeightfieldTerrainDefinition } from "../Terrain";
import { heightfieldGroundHeightAt } from "./heightfield-grid";

/**
 * The height a body stands on at (x, z): the ground, or the ice over it
 * where frozen water covers a dip. Null outside the footprint.
 */
export function heightfieldSurfaceHeightAt(
  terrain: HeightfieldTerrainDefinition,
  x: number,
  z: number,
): number | null {
  const ground = heightfieldGroundHeightAt(terrain, x, z);
  if (ground === null || !terrain.water?.frozen) {
    return ground;
  }
  return Math.max(ground, terrain.water.level);
}

/**
 * The surface height of the open (unfrozen) water over (x, z) — where the
 * ground lies beneath it — or null where it is dry, frozen or outside the
 * footprint.
 */
export function heightfieldWaterLevelAt(
  terrain: HeightfieldTerrainDefinition,
  x: number,
  z: number,
): number | null {
  const water = terrain.water;
  if (!water || water.frozen) {
    return null;
  }
  const ground = heightfieldGroundHeightAt(terrain, x, z);
  return ground !== null && ground < water.level ? water.level : null;
}

/** Whether any of the tile's own vertices lies beneath its water's surface. */
export function heightfieldHasSubmergedGround(
  terrain: HeightfieldTerrainDefinition,
): boolean {
  const water = terrain.water;
  if (!water) {
    return false;
  }
  // The grid's lowest vertex inside the footprint is origin[1]
  return terrain.origin[1] < water.level;
}
