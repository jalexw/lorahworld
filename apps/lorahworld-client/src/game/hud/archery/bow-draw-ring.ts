// bow-draw-ring.ts
//
// The charge ring drawn around the crosshair while a bow is drawn: how much
// of it is filled and what state the draw is in. Pure, so it is unit tested.

import { BOW_MIN_DRAW_FRACTION } from "@lorahworld/common/Archery";

/**
 * - `idle`: nothing drawn.
 * - `weak`: drawn too little to loose — letting go just lowers the bow.
 * - `drawing`: letting go looses an arrow, not yet at full strength.
 * - `full`: full draw, the hardest shot (and a Volley, if learned).
 */
export type BowDrawRingState = "idle" | "weak" | "drawing" | "full";

export interface IBowDrawRing {
  /** How much of the ring is filled, 0 to 1. */
  fill: number;
  state: BowDrawRingState;
}

export function getBowDrawRing(draw_fraction: number | null): IBowDrawRing {
  if (draw_fraction === null) {
    return { fill: 0, state: "idle" };
  }
  const fill: number = Math.min(1, Math.max(0, draw_fraction));
  if (fill >= 1) {
    return { fill, state: "full" };
  }
  return { fill, state: fill < BOW_MIN_DRAW_FRACTION ? "weak" : "drawing" };
}

/** The ring's stroke colour for each state. */
export const BOW_DRAW_RING_COLORS: Record<BowDrawRingState, string> = {
  idle: "rgba(255,255,255,0.25)",
  weak: "rgba(255,255,255,0.55)",
  drawing: "rgba(255,236,179,0.95)",
  full: "rgba(255,196,0,1)",
};

/** "12 arrows", "1 arrow", "No arrows". */
export function formatArrowCount(count: number): string {
  if (count <= 0) {
    return "No arrows";
  }
  return `${count} arrow${count === 1 ? "" : "s"}`;
}
