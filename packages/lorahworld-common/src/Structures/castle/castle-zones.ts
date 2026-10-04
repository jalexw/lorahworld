// castle-zones.ts
//
// Which part of an abandoned castle a layout tile belongs to, as the
// builder needs to know it: the curtain wall's band round the edge (its
// outer row carries the battlements, the rest is the wall walk, towers and
// the gate cut through it), the keep, or the courtyard. Pure functions of
// the rolled plan.

import { isInRect } from "@/Dungeons/castle/castle-geometry";
import type { ICastlePlan } from "@/Dungeons/castle/castle-plan";

export type TCastleZone = "outside" | "curtain" | "keep" | "courtyard";

/** How many tiles in from the castle's outer edge a tile lies (0 on the edge; -1 outside). */
export function castleEdgeDistance(plan: ICastlePlan, col: number, row: number): number {
  const { castle } = plan;
  if (!isInRect(castle, col, row)) {
    return -1;
  }
  return Math.min(
    col - castle.col,
    row - castle.row,
    castle.col + castle.width - 1 - col,
    castle.row + castle.depth - 1 - row,
  );
}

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

/**
 * Whether a tile is on the wall walk: in the curtain wall's band, inside
 * its battlement row — where the walk runs, through any tower in its way.
 */
export function isCastleWallWalkTile(plan: ICastlePlan, col: number, row: number): boolean {
  const distance: number = castleEdgeDistance(plan, col, row);
  return distance >= 1 && distance < plan.curtain_thickness;
}
