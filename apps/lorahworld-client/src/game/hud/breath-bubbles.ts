// breath-bubbles.ts
//
// The HUD's breath meter as a row of bubbles, one per second of breath
// (see `physics/water/breath.ts` in the common package): full bubbles for
// the breath left, the one being used up popping, and burst ones for what
// is gone. Pure.

import { BREATH_MAX_SECONDS } from "@lorahworld/common/physics/water/breath";

export type BreathBubble = "full" | "popping" | "burst";

/** How many bubbles the meter shows. */
export const BREATH_BUBBLE_COUNT: number = BREATH_MAX_SECONDS;

/** The bubbles for `breath` seconds left (null — a full breath — shows no meter). */
export function getBreathBubbles(breath: number | null | undefined): BreathBubble[] | null {
  if (breath === null || breath === undefined || !Number.isFinite(breath)) {
    return null;
  }
  const seconds_per_bubble = BREATH_MAX_SECONDS / BREATH_BUBBLE_COUNT;
  const left = Math.min(Math.max(breath, 0), BREATH_MAX_SECONDS) / seconds_per_bubble;
  return Array.from({ length: BREATH_BUBBLE_COUNT }, (_, index): BreathBubble => {
    if (index + 1 <= left) {
      return "full";
    }
    return index < left ? "popping" : "burst";
  });
}
