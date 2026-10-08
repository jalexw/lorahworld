// mob-sight.ts
//
// Whether a mob can see a player: nothing solid lies across the straight
// line from its eyes to the player's chest, sampled along it point by
// point (terrain, and solid blocks as they stand — so a monster sees under
// a gate's lintel or a bridge, but not through a wall). Used where walls are
// meant to hide players — in a dungeon, a monster only notices someone it
// can see, rather than everyone within its aggro radius through the wall
// (see simulate-mobs.ts).

import {
  resolveWorldCollision,
  type IWorldCollision,
  type TWorldCollisionSource,
} from "@/physics/collision/WorldCollision";
import { isPointInsideSolid } from "@/physics/collision/point-queries";

/** How far apart the sight line is sampled (world units). */
const SIGHT_SAMPLE_SPACING = 0.5 as const satisfies number;
/** How high on a player the sight line aims (world units above their feet). */
export const SIGHT_TARGET_HEIGHT = 1 as const satisfies number;

export function hasLineOfSight(
  source: TWorldCollisionSource,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): boolean {
  const world: IWorldCollision = resolveWorldCollision(source);
  const dx: number = to[0] - from[0];
  const dy: number = to[1] - from[1];
  const dz: number = to[2] - from[2];
  const horizontal: number = Math.hypot(dx, dz);
  const samples: number = Math.ceil(horizontal / SIGHT_SAMPLE_SPACING);
  // Skip both ends: the mob's and the player's own footing
  for (let i = 1; i < samples; i++) {
    const t: number = i / samples;
    if (isPointInsideSolid(world, from[0] + dx * t, from[1] + dy * t, from[2] + dz * t)) {
      return false;
    }
  }
  return true;
}
