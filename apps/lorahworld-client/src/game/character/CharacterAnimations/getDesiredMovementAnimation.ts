import type { CharacterAnimationClipId } from "./CharacterAnimationClipLoaders";

/** The clips picked purely from a player's velocity and crouch state. */
export type MovementAnimationClipId = Extract<
  CharacterAnimationClipId,
  "idle" | "walking" | "running" | "jumping" | "crouching" | "crouch_walking"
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
 * Picks the animation a player's velocity and crouch state call for.
 *
 * @param velocity - the player's current velocity, or null when unknown
 * @param currentAnimation - the animation already playing, used to apply
 *   hysteresis around the walk/run boundary
 * @param crouching - whether the player is holding crouch. Crouching is a
 *   held input rather than something inferable from the velocity (a crouching
 *   player and a player coasting to a stop move at similar speeds), so it is
 *   passed in: the local player's own input for the character they control,
 *   and the crouch state the server broadcasts for everyone else.
 */
export function getDesiredMovementAnimation(
  velocity: readonly [number, number, number] | null,
  currentAnimation?: string | null,
  crouching?: boolean,
): MovementAnimationClipId {
  if (!velocity) return crouching ? "crouching" : "idle";
  const [vx, vy, vz] = velocity;
  // Airborne (jumping or falling) — a crouching player who jumps is in the
  // air like anyone else, so the jump reads over the crouch
  if (Math.abs(vy) > AIRBORNE_VERTICAL_SPEED) {
    return "jumping";
  }
  const horizontalSpeed = Math.hypot(vx, vz);
  const moving: boolean = horizontalSpeed > MOVING_HORIZONTAL_SPEED;

  // Crouching caps the player's speed well below the run threshold, so the
  // crouch clips only ever split on whether the player is moving at all
  if (crouching) {
    return moving ? "crouch_walking" : "crouching";
  }

  if (!moving) {
    return "idle";
  }
  const runThreshold =
    currentAnimation === "running"
      ? RUNNING_HORIZONTAL_SPEED - RUNNING_SPEED_HYSTERESIS
      : RUNNING_HORIZONTAL_SPEED;
  return horizontalSpeed >= runThreshold ? "running" : "walking";
}

export default getDesiredMovementAnimation;
