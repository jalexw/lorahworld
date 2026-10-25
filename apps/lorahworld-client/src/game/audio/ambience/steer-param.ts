// steer-param.ts
//
// Gliding a live Web Audio parameter toward a value the frame loop asks for,
// without flooding its automation timeline: a new glide (`setTargetAtTime`,
// smooth, no zipper noise) is sent only when the target has moved
// meaningfully from the last one sent — a couple of percent for a gain, a
// percent for a frequency — and always when a layer is asked to go silent.
// A target that is not a finite number is never sent (the API would throw
// in the middle of the frame loop). Pure over the structural Web Audio slice.

import type { ILiveAudioParam } from "../live-audio-api";

/** A gain change smaller than this share of the gain (or than the floor) is not sent. */
export const GAIN_STEER_RATIO = 0.02 as const satisfies number;
export const GAIN_STEER_FLOOR = 0.0005 as const satisfies number;

/** A frequency change smaller than this share of it is not sent. */
export const HZ_STEER_RATIO = 0.01 as const satisfies number;

/** Whether a new gain target is worth sending, given the last one sent. */
export function isGainChangeMeaningful(sent: number, target: number): boolean {
  if (target === sent || !Number.isFinite(target)) {
    return false;
  }
  if (target === 0) {
    return true; // silence is always sent, so a layer never hangs on faintly
  }
  return Math.abs(target - sent) >= Math.max(GAIN_STEER_FLOOR, GAIN_STEER_RATIO * Math.max(target, sent));
}

/** Whether a new frequency target is worth sending, given the last one sent. */
export function isHzChangeMeaningful(sent: number, target: number): boolean {
  if (!(target > 0) || !Number.isFinite(target)) {
    return false;
  }
  if (!(sent > 0)) {
    return target !== sent;
  }
  return Math.abs(target / sent - 1) >= HZ_STEER_RATIO;
}

/**
 * Glide `param` to `target` from `now` when the change is meaningful;
 * returns the value now held as sent (the caller keeps it for next time).
 */
export function steerGain(
  param: ILiveAudioParam,
  sent: number,
  target: number,
  now: number,
  glide_seconds: number,
): number {
  if (!isGainChangeMeaningful(sent, target)) {
    return sent;
  }
  param.setTargetAtTime(target, now, glide_seconds);
  return target;
}

/** {@link steerGain} for a filter's cutoff. */
export function steerHz(
  param: ILiveAudioParam,
  sent: number,
  target: number,
  now: number,
  glide_seconds: number,
): number {
  if (!isHzChangeMeaningful(sent, target)) {
    return sent;
  }
  param.setTargetAtTime(target, now, glide_seconds);
  return target;
}
