// prefab-rotation.ts
//
// Turning a prefab about its anchor by quarter turns clockwise seen from
// above (north → east → south → west), the way `rotateBlockFacing` turns a
// facing and a castle's site turns its layout: an offset north of the
// anchor ends up east of it.

import type { PrefabRotation } from "./PrefabType";

/** A rotation as one of the four quarter turns (any integer accepted). */
export function normalizePrefabRotation(quarter_turns: number): PrefabRotation {
  return (((Math.round(quarter_turns) % 4) + 4) % 4) as PrefabRotation;
}

/** An offset along the ground (dx, dz) turned `rotation` quarter turns clockwise. */
export function rotatePrefabOffset(
  dx: number,
  dz: number,
  rotation: number,
): [dx: number, dz: number] {
  switch (normalizePrefabRotation(rotation)) {
    case 0:
      return [dx, dz];
    case 1:
      return [-dz + 0, dx];
    case 2:
      return [-dx + 0, -dz + 0];
    case 3:
      return [dz, -dx + 0];
  }
}
