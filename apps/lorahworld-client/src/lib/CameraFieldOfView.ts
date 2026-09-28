// CameraFieldOfView.ts
//
// The game camera's field of view, and how it opens up while the player
// sprints: the view widens with how far past their normal top speed they
// are going, the way a burst of speed stretches the world past the edges of
// the screen — and how it narrows as a bow is drawn, the archer's eye
// settling on the target. Pure, so the numbers are unit-tested;
// `useSprintFieldOfView` applies them to the camera every frame.

import { SPRINT_SPEED_MULTIPLIER } from "@lorahworld/common/physics";

/**
 * The camera's vertical field of view in degrees while the player is not
 * going faster than their normal top speed (three.js's default, which the
 * game has always rendered at).
 */
export const BASE_FIELD_OF_VIEW_DEGREES = 50 as const satisfies number;

/**
 * How much wider the view is at a full sprint, as a multiplier on the base:
 * enough to feel the burst of speed, little enough that the crosshair's
 * surroundings do not visibly swim.
 */
export const SPRINT_FIELD_OF_VIEW_MULTIPLIER = 1.12 as const satisfies number;

/**
 * How much narrower the view is at a bow's full draw, as a multiplier on
 * whatever it would otherwise be: a gentle aim zoom, not a scope.
 */
export const BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER = 0.86 as const satisfies number;

/**
 * Time constant (seconds) the view eases toward its target with, so a sprint
 * starting, a sprint-jump landing, or a reconciliation's velocity hiccup
 * never snaps the zoom.
 */
export const FIELD_OF_VIEW_EASE_SECONDS = 0.15 as const satisfies number;

/**
 * How far into the sprint's extra speed a player moving at
 * `horizontalSpeed` is: 0 at or below their normal top speed (the base
 * movement speed scaled by their Speed stat), 1 at their full sprint speed
 * or beyond (a sprint-jump's lunge). Anything non-finite is 0.
 */
export function sprintSpeedFraction(
  horizontalSpeed: number,
  normalTopSpeed: number,
): number {
  if (
    !Number.isFinite(horizontalSpeed) ||
    !Number.isFinite(normalTopSpeed) ||
    normalTopSpeed <= 0
  ) {
    return 0;
  }
  const extra: number = horizontalSpeed / normalTopSpeed - 1;
  return Math.min(1, Math.max(0, extra / (SPRINT_SPEED_MULTIPLIER - 1)));
}

/** The field of view (degrees) at `sprintFraction` (0..1) of a full sprint. */
export function sprintFieldOfView(
  baseFieldOfView: number,
  sprintFraction: number,
): number {
  const fraction: number = Number.isFinite(sprintFraction)
    ? Math.min(1, Math.max(0, sprintFraction))
    : 0;
  return (
    baseFieldOfView * (1 + (SPRINT_FIELD_OF_VIEW_MULTIPLIER - 1) * fraction)
  );
}

/**
 * Frame-rate independent exponential ease of `current` toward `target`:
 * after `timeConstantSeconds` about 63% of the gap is closed, whatever the
 * frame rate. A non-positive time constant jumps straight to the target.
 */
export function easeTowards(
  current: number,
  target: number,
  deltaSeconds: number,
  timeConstantSeconds: number,
): number {
  if (!(timeConstantSeconds > 0)) {
    return target;
  }
  const delta: number = Number.isFinite(deltaSeconds)
    ? Math.max(0, deltaSeconds)
    : 0;
  return current + (target - current) * (1 - Math.exp(-delta / timeConstantSeconds));
}

/**
 * The field of view (degrees) narrowed by a bow drawn `drawFraction` (0..1,
 * how far back its string is) of the way to full draw.
 */
export function bowDrawFieldOfView(
  fieldOfView: number,
  drawFraction: number,
): number {
  const fraction: number = Number.isFinite(drawFraction)
    ? Math.min(1, Math.max(0, drawFraction))
    : 0;
  return fieldOfView * (1 - (1 - BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER) * fraction);
}
