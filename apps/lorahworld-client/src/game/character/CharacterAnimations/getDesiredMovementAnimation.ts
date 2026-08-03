import type { CharacterAnimationClipId } from "./CharacterAnimationClipLoaders";

/** The clips picked purely from a player's velocity. */
export type MovementAnimationClipId = Extract<
  CharacterAnimationClipId,
  "idle" | "walking" | "running" | "jumping"
>;

/**
 * Vertical speed above which a player counts as airborne. Grounded players
 * report ~0 vertical velocity, so a threshold well above the per-step gravity
 * step avoids false positives while walking down slopes.
 */
const AIRBORNE_VERTICAL_SPEED = 1.0;

/** Horizontal speed above which a grounded player is moving rather than idle */
const MOVING_HORIZONTAL_SPEED = 0.1;

/**
 * Horizontal speed at which the walk gives way to the run. Players accelerate
 * to roughly 7.5 units/sec on a single axis (more on a diagonal), so this sits
 * below a full-tilt sprint but above the friction tail a player coasts through
 * when they let go of the movement keys.
 */
const RUNNING_HORIZONTAL_SPEED = 5.5;

/**
 * Once running, a player has to drop this far below
 * {@link RUNNING_HORIZONTAL_SPEED} before falling back to the walk, so a speed
 * hovering right at the boundary does not flip-flop between the two clips.
 */
const RUNNING_SPEED_HYSTERESIS = 1.0;

/**
 * Picks the animation a player's velocity calls for.
 *
 * @param velocity - the player's current velocity, or null when unknown
 * @param currentAnimation - the animation already playing, used to apply
 *   hysteresis around the walk/run boundary
 */
export function getDesiredMovementAnimation(
  velocity: readonly [number, number, number] | null,
  currentAnimation?: string | null,
): MovementAnimationClipId {
  if (!velocity) return "idle";
  const [vx, vy, vz] = velocity;
  // Airborne (jumping or falling)
  if (Math.abs(vy) > AIRBORNE_VERTICAL_SPEED) {
    return "jumping";
  }
  const horizontalSpeed = Math.hypot(vx, vz);
  if (horizontalSpeed <= MOVING_HORIZONTAL_SPEED) {
    return "idle";
  }
  const runThreshold =
    currentAnimation === "running"
      ? RUNNING_HORIZONTAL_SPEED - RUNNING_SPEED_HYSTERESIS
      : RUNNING_HORIZONTAL_SPEED;
  return horizontalSpeed >= runThreshold ? "running" : "walking";
}

export default getDesiredMovementAnimation;
