// valley-spine.ts
//
// How far a point lies beyond the valley floor's edge: its distance from the
// spine (`VALLEY_SPINE`, the nearest point of any of its stretches) less the
// floor's half width there. Negative on the floor (the further in, the
// lower), zero at its edge, positive up the walls and beyond. The spine's
// ends round the valley's head and foot off.

import { VALLEY_SPINE, type IValleySpinePoint } from "./valley-plan";

/** How far beyond the floor's edge (x, z) lies; negative on the floor. */
export function valleyEdgeDistance(
  x: number,
  z: number,
  spine: readonly IValleySpinePoint[] = VALLEY_SPINE,
): number {
  let nearest = Infinity;
  for (let i = 0; i + 1 < spine.length; i++) {
    const a = spine[i]!;
    const b = spine[i + 1]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const length_sq: number = dx * dx + dz * dz;
    const t: number =
      length_sq === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length_sq));
    const px: number = a.x + dx * t;
    const pz: number = a.z + dz * t;
    const half_width: number = a.half_width + (b.half_width - a.half_width) * t;
    nearest = Math.min(nearest, Math.hypot(x - px, z - pz) - half_width);
  }
  return nearest;
}
