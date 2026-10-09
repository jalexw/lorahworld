// castle-zones.ts
//
// Which part of an abandoned castle a layout tile belongs to, as the
// builder needs to know it: the curtain wall's band round the edge (its
// outer row carries the battlements, the rest is the wall walk, towers and
// the gate cut through it), the keep, or the courtyard. Pure functions of
// the rolled plan.

import { isInRect } from "@/Dungeons/castle/castle-geometry";
import type { ICastlePlan } from "@/Dungeons/castle/castle-plan";
import { castleEdgeDistance } from "@/Dungeons/castle/castle-wall-walk";

// The edge distance and the walk's tiles are the Demon King's castle's
// too, and live with its walls
export { castleEdgeDistance, isCastleWallWalkTile } from "@/Dungeons/castle/castle-wall-walk";

export type TCastleZone = "outside" | "curtain" | "keep" | "courtyard";

export function castleZoneAt(plan: ICastlePlan, col: number, row: number): TCastleZone {
  const distance: number = castleEdgeDistance(plan, col, row);
  if (distance < 0) {
    return "outside";
  }
  if (distance < plan.curtain_thickness) {
    return "curtain";
  }
  return isInRect(plan.keep, col, row) ? "keep" : "courtyard";
}
