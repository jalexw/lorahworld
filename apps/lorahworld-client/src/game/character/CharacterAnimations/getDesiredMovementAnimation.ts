import type { CharacterAnimationClipId } from "./CharacterAnimationClipLoaders";

/** The clips picked purely from a player's velocity and crouch state. */
export type MovementAnimationClipId = Extract<
  CharacterAnimationClipId,
  | "idle"
  | "walking"
  | "running"
  | "sprinting"
  | "jumping"
  | "crouching"
  | "crouch_walking"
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
 * Horizontal speed at which the walk gives way to the jog (the `running`
 * clip) for a character who is not sprinting. A player moving normally
 * settles at WALK_SPEED and jogs; the walk covers the speeds below —
 * setting off, coasting to a stop, a slow Speed stat, a mob wandering
 * about. This sits between the two clips' own ground speeds (the walk's
 * 2.5, the jog's WALK_SPEED), where each is stretched about as far from its
 * drawn stride as the other.
 */
const RUNNING_HORIZONTAL_SPEED = 4.0;

/**
 * Once running, a character has to drop this far below
 * {@link RUNNING_HORIZONTAL_SPEED} before falling back to the walk, so a speed
 * hovering right at the boundary does not flip-flop between the two clips.
 */
const RUNNING_SPEED_HYSTERESIS = 0.8;

/**
 * Picks the animation a player's velocity, crouch and sprint state call for.
 *
 * @param velocity - the player's current velocity, or null when unknown
 * @param currentAnimation - the animation already playing, used to apply
 *   hysteresis around the walk/run boundary
 * @param crouching - whether the player is holding crouch. Crouching is a
 *   held input rather than something inferable from the velocity (a crouching
 *   player and a player coasting to a stop move at similar speeds), so it is
 *   passed in: the local player's own input for the character they control,
 *   and the crouch state the server broadcasts for everyone else.
 * @param sprinting - whether the player is sprinting (the same two sources
 *   as crouching: the local prediction's stamina-gated sprint, or the
 *   server's broadcast). A moving sprinter always plays the sprint clip,
 *   whatever their exact speed — its playback rate follows the speed (see
 *   `locomotion-playback.ts`), so the first steps of a sprint simply read as
 *   a quickening stride.
 */
export function getDesiredMovementAnimation(
  velocity: readonly [number, number, number] | null,
  currentAnimation?: string | null,
  crouching?: boolean,
  sprinting?: boolean,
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
  if (sprinting) {
    return "sprinting";
  }
  // A sprinter letting go of Shift (or running out of stamina) is already
  // moving fast: they ease back into the jog, not the walk
  const alreadyRunning: boolean =
    currentAnimation === "running" || currentAnimation === "sprinting";
  const runThreshold = alreadyRunning
    ? RUNNING_HORIZONTAL_SPEED - RUNNING_SPEED_HYSTERESIS
    : RUNNING_HORIZONTAL_SPEED;
  return horizontalSpeed >= runThreshold ? "running" : "walking";
}

export default getDesiredMovementAnimation;
