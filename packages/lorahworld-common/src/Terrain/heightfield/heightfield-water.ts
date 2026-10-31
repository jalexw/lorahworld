// heightfield-water.ts
//
// The water over a heightfield tile. Open water is a level surface over
// wherever the ground dips beneath it: bodies wade through it and sink in
// it, standing on the bottom. Frozen water is ice at the same level, which
// is ground to stand on instead — over the whole tile, or (where a frozen
// sea meets an open one) only over some of its columns: floes on open
// water, leads through the ice (`heightfield-column-mix.ts`).

import type { HeightfieldTerrainDefinition } from "../Terrain";
import { heightfieldGroundHeightAt } from "./heightfield-grid";
import { heightfieldWaterFrozenAt } from "./heightfield-column-mix";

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
  const water = terrain.water;
  if (ground === null || !water || ground >= water.level || !heightfieldWaterFrozenAt(terrain, x, z)) {
    return ground;
  }
  return water.level;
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
  if (!water || (water.frozen && !water.frozen_exceptions?.length)) {
    return null;
  }
  const ground = heightfieldGroundHeightAt(terrain, x, z);
  return ground !== null && ground < water.level && !heightfieldWaterFrozenAt(terrain, x, z)
    ? water.level
    : null;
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
