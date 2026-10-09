// step-smoothing.ts
//
// Presentation-only easing of the controlled player's steps up and down.
// The movement physics snaps a walking body onto what it steps up to — a
// stair's tread or step, half a block, in a single fixed step — and plants
// it straight down onto the next one going down. Drawn as is, a flight of
// stairs is a run of half-block pops of the character and of the camera
// riding it. So while the body walks (standing on the ground this frame and
// the last), any sudden change in its height is taken up by an offset the
// drawn character starts from, then eased away: quickly while it is large,
// and never slower than `STEP_SMOOTHING_MIN_SPEED`, which is faster than
// any gentle slope rises, so walking over terrain is drawn exactly where it
// is. Jumps, falls and landings are never smoothed, and anything bigger
// than a block (a teleport) snaps.
//
// Only the drawing moves: the prediction, the server and every collision
// check use the body's real position.

/** How long the catch-up takes to shrink a large offset by a factor of e. */
export const STEP_SMOOTHING_SECONDS = 0.05 as const satisfies number;

/**
 * The slowest the drawn height ever catches up (world units per second):
 * above the rise of any walkable slope, so terrain is never smoothed.
 */
export const STEP_SMOOTHING_MIN_SPEED = 6 as const satisfies number;

/** The biggest change in height eased (or lag ever kept): a block. */
export const MAX_SMOOTHED_STEP = 1 as const satisfies number;

export interface IStepSmoothing {
  /** Drawn height minus the body's height: negative just after a step up. */
  readonly offset: number;
  /** The body's height last frame (null before the first). */
  readonly last_y: number | null;
  /** Whether the body stood on the ground last frame. */
  readonly was_grounded: boolean;
}

export const INITIAL_STEP_SMOOTHING: IStepSmoothing = {
  offset: 0,
  last_y: null,
  was_grounded: false,
};

/**
 * One frame: the body is at height `y`, `grounded` when it is standing on
 * something (its latest physics step left it no vertical velocity). Draw it
 * at `y + offset` of the result.
 */
export function advanceStepSmoothing(
  previous: IStepSmoothing,
  y: number,
  grounded: boolean,
  delta_seconds: number,
): IStepSmoothing {
  let offset: number = previous.offset;
  if (previous.last_y !== null && grounded && previous.was_grounded) {
    const rise: number = y - previous.last_y;
    if (Math.abs(rise) <= MAX_SMOOTHED_STEP) {
      // Start the drawing from where it was
      offset -= rise;
    }
  }
  const catch_up: number =
    Math.max(STEP_SMOOTHING_MIN_SPEED, Math.abs(offset) / STEP_SMOOTHING_SECONDS) *
    Math.max(0, delta_seconds);
  const remaining: number = Math.min(
    Math.max(0, Math.abs(offset) - catch_up),
    MAX_SMOOTHED_STEP,
  );
  return {
    offset: remaining === 0 ? 0 : Math.sign(offset) * remaining,
    last_y: y,
    was_grounded: grounded,
  };
}
