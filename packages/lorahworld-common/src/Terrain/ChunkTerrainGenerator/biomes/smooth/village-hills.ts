// village-hills.ts
//
// The hills partly give way to a village: VILLAGE_HILL_SCALE of their height
// is left in its middle, growing back to all of it from VILLAGE_HILL_INSET
// inside its footprint's edge to VILLAGE_HILL_FADE beyond it, round its
// corners — a gradual rise with no outline of its own. The planner
// sketches a village's land with it, and every tile shapes its hills by it,
// so the ground a village is judged on is the ground it gets. Pure.

import type { IVillageRect } from "@/Villages/village-rect";
import { VILLAGE_HILL_FADE, VILLAGE_HILL_INSET, VILLAGE_HILL_SCALE } from "./constants";

/** How far (x, z) lies beyond a footprint's edge (its cells span vertices min .. max + 1); negative inside it. */
function distanceBeyondFootprint(footprint: IVillageRect, x: number, z: number): number {
  const dx = Math.max(footprint.min_x - x, x - (footprint.max_x + 1));
  const dz = Math.max(footprint.min_z - z, z - (footprint.max_z + 1));
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
}

/** How much of the hills' height a village with this footprint leaves at world (x, z). */
export function villageHillScale(footprint: IVillageRect, x: number, z: number): number {
  const beyond = distanceBeyondFootprint(footprint, x, z);
  const t = Math.min(Math.max((beyond + VILLAGE_HILL_INSET) / (VILLAGE_HILL_INSET + VILLAGE_HILL_FADE), 0), 1);
  return VILLAGE_HILL_SCALE + (1 - VILLAGE_HILL_SCALE) * t * t * (3 - 2 * t);
}
