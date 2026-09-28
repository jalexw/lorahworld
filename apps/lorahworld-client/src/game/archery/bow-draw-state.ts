// bow-draw-state.ts
//
// The local archer's bow, as the client animates it. The server times the
// real draw (from the tick its startDrawingBow lands on); the client runs
// the same clock from the moment the button went down, which is what the
// animation, the string and the HUD's charge ring follow. Pure, so the
// curves are unit tested.

import {
  getBowDrawFraction,
  type BowId,
} from "@lorahworld/common/Archery";

/** A bow being drawn by the local player. */
export interface ILocalBowDraw {
  bow_id: BowId;
  /** The hotbar slot it was drawn from (switching away lowers it). */
  inventory_slot: number;
  /** performance.now() when the draw began. */
  started_at_ms: number;
  /** Seconds to full draw for this archer (their skills included). */
  draw_seconds: number;
}

/**
 * Share of the draw spent bringing the bow up and nocking before the string
 * starts to come back — the draw clip's nocked keyframe (clips/bow-drawing.ts).
 */
export const BOW_DRAW_RAISE_FRACTION = 0.2 as const satisfies number;

/** How long a loosed bow is held on the target (the release clip's length). */
export const BOW_RELEASE_HOLD_MS = 400 as const satisfies number;

/** How long a bow takes to drop back out of the aim after a shot or a lowering. */
export const BOW_AIM_LOWER_MS = 200 as const satisfies number;

/** How far into the draw the archer is, in [0, 1]. */
export function getLocalBowDrawFraction(draw: ILocalBowDraw, now_ms: number): number {
  return getBowDrawFraction((now_ms - draw.started_at_ms) / 1000, draw.draw_seconds);
}

/**
 * How far back the string is, in [0, 1]: nothing while the bow comes up,
 * then climbing to full at full draw.
 */
export function getBowStringPullFraction(draw_fraction: number): number {
  const pull: number =
    (draw_fraction - BOW_DRAW_RAISE_FRACTION) / (1 - BOW_DRAW_RAISE_FRACTION);
  return Math.min(1, Math.max(0, pull));
}

export interface IBowAimState {
  draw: ILocalBowDraw | null;
  /** performance.now() the bow last left the aim (a shot, or lowered). */
  lowered_at_ms: number | null;
  /** Whether that was a shot (held on the target a moment) or a lowering. */
  loosed: boolean;
}

/**
 * How much the bow is up in the aim, in [0, 1]: climbing over the raise at
 * the start of a draw, full while drawn, held through a shot's
 * follow-through, then easing back down. The third-person bow turns upright
 * by this much, and the character faces the aim while it is above zero.
 */
export function getBowAimWeight(state: IBowAimState, now_ms: number): number {
  if (state.draw) {
    const raise_ms: number =
      state.draw.draw_seconds * 1000 * BOW_DRAW_RAISE_FRACTION;
    if (raise_ms <= 0) {
      return 1;
    }
    return Math.min(1, Math.max(0, (now_ms - state.draw.started_at_ms) / raise_ms));
  }
  if (state.lowered_at_ms === null) {
    return 0;
  }
  const since: number = now_ms - state.lowered_at_ms - (state.loosed ? BOW_RELEASE_HOLD_MS : 0);
  if (since <= 0) {
    return 1;
  }
  return Math.max(0, 1 - since / BOW_AIM_LOWER_MS);
}
