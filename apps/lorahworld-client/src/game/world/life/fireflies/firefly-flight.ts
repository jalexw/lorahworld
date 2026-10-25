// firefly-flight.ts
//
// Where a firefly is and how brightly it glows at a moment: a slow,
// looping wander round its home (a couple of incommensurate waves per
// axis, so it never retraces a figure) and a flash now and then on its own
// beat, dim in between — so a meadow of them blinks out of step. A pure
// function of the firefly and the clock: the frame loop keeps no state.

import { fract, smoothstep } from "../shared/life-math";
import type { IFireflyAnchor } from "./firefly-field";

/** How bright a firefly is between flashes, as a share of a flash. */
export const FIREFLY_DIM_GLOW = 0.12 as const satisfies number;
/** How far it bobs up and down (world units). */
export const FIREFLY_BOB = 0.3 as const satisfies number;

export interface IFireflySample {
  x: number;
  y: number;
  z: number;
  /** How brightly it glows, in [FIREFLY_DIM_GLOW, 1]. */
  glow: number;
}

export function createFireflySample(): IFireflySample {
  return { x: 0, y: 0, z: 0, glow: 0 };
}

/**
 * A flash on a beat of `period` seconds starting `phase` of the way in:
 * a quick rise, a short hold, a slower fade back to the dim glow.
 */
export function fireflyBlink(time: number, period: number, phase: number): number {
  const u: number = fract(time / period + phase);
  const flash: number = smoothstep(0, 0.05, u) * (1 - smoothstep(0.16, 0.45, u));
  return FIREFLY_DIM_GLOW + (1 - FIREFLY_DIM_GLOW) * flash;
}

export function sampleFirefly(anchor: IFireflyAnchor, time: number, out: IFireflySample): IFireflySample {
  const t: number = time * anchor.speed;
  out.x =
    anchor.x +
    anchor.wander * (0.7 * Math.sin(t + anchor.phase_x) + 0.3 * Math.sin(t * 2.3 + anchor.phase_z * 1.7));
  out.z =
    anchor.z +
    anchor.wander * (0.7 * Math.sin(t * 0.83 + anchor.phase_z) + 0.3 * Math.sin(t * 1.9 + anchor.phase_x * 1.3));
  out.y =
    anchor.y +
    FIREFLY_BOB * (0.75 * Math.sin(t * 0.6 + anchor.phase_y) + 0.25 * Math.sin(t * 2.9 + anchor.phase_x));
  out.glow = fireflyBlink(time, anchor.blink_period, anchor.blink_phase);
  return out;
}
