// footstep-cadence.ts
//
// When the local player's feet strike the ground, in step with their drawn
// stride: the same movement clip the animation controller picks (walk, jog,
// sprint or crouch walk, `getDesiredMovementAnimation`) played at the same
// rate (`locomotionPlaybackRate`, from the clip's own cycle and ground
// speed), so a step sounds as each foot comes down — every locomotion clip
// plants the left foot at the start of its cycle and the right halfway.
// Steps only while standing on something (the physics leaves a grounded
// body no vertical velocity); coming down after a jump or a fall is a
// landing instead, harder the faster the fall. Pure: the caller keeps the
// state and hands in the prediction's velocity each frame.

import {
  getDesiredMovementAnimation,
  type MovementAnimationClipId,
} from "@/game/character/CharacterAnimations/getDesiredMovementAnimation";
import { locomotionPlaybackRate } from "@/game/character/CharacterAnimations/locomotion-playback";
import walking from "@/game/character/CharacterAnimations/clips/walking";
import running from "@/game/character/CharacterAnimations/clips/running";
import sprinting from "@/game/character/CharacterAnimations/clips/sprinting";
import crouchWalking from "@/game/character/CharacterAnimations/clips/crouch-walking";

export interface IFootstepCadence {
  /** The clip's cycle (two steps), in seconds, and the ground speed it is drawn for. */
  cycle_seconds: number;
  ground_speed: number;
  /** How loud its steps are, in (0, 1]. */
  loudness: number;
}

/** The cadence of each stepping clip, read off the clips themselves. */
export const FOOTSTEP_CADENCES: Readonly<Partial<Record<MovementAnimationClipId, IFootstepCadence>>> = {
  crouch_walking: { cycle_seconds: crouchWalking.duration, ground_speed: crouchWalking.groundSpeed ?? 1, loudness: 0.4 },
  walking: { cycle_seconds: walking.duration, ground_speed: walking.groundSpeed ?? 1, loudness: 0.65 },
  running: { cycle_seconds: running.duration, ground_speed: running.groundSpeed ?? 1, loudness: 0.85 },
  sprinting: { cycle_seconds: sprinting.duration, ground_speed: sprinting.groundSpeed ?? 1, loudness: 1 },
};

/** Where in the cycle a stride starts from standing: the first step lands a fifth of a cycle in. */
export const FOOTSTEP_START_PHASE = 0.3 as const satisfies number;

/** Steps wait until the body has stood this long (a ceiling bump mid-jump is not a step). */
export const FOOTSTEP_MIN_GROUNDED_SECONDS = 0.03 as const satisfies number;

/** A landing needs at least this long in the air, and this fast a fall (world units/s). */
export const LANDING_MIN_AIR_SECONDS = 0.12 as const satisfies number;
export const LANDING_MIN_FALL_SPEED = 5 as const satisfies number;
/** A fall this fast or faster lands as hard as it gets. */
export const LANDING_HARD_FALL_SPEED = 16 as const satisfies number;

/** The longest frame stepped through at once. */
const MAX_FOOTSTEP_STEP_SECONDS = 0.1;

export interface IFootstepState {
  /** Through the stride cycle, in [0, 1): a foot strikes at 0 and at 0.5. */
  phase: number;
  /** The clip the stride follows (for the walk/jog hysteresis). */
  clip: MovementAnimationClipId | null;
  grounded_seconds: number;
  airborne_seconds: number;
  /** The fastest the body fell while airborne. */
  fall_speed: number;
}

export type FootstepEventKind = "none" | "step" | "land";

export interface IFootstepEvent {
  kind: FootstepEventKind;
  /** A step's loudness in (0, 1]. */
  loudness: number;
  /** A landing's impact in [0, 1]. */
  impact: number;
}

export function createFootstepState(): IFootstepState {
  return { phase: FOOTSTEP_START_PHASE, clip: null, grounded_seconds: 0, airborne_seconds: 0, fall_speed: 0 };
}

export function createFootstepEvent(): IFootstepEvent {
  return { kind: "none", loudness: 0, impact: 0 };
}

/** One frame: what the feet did, written into `out` (and returned as its kind). */
export function advanceFootsteps(
  state: IFootstepState,
  velocity: readonly [number, number, number],
  crouching: boolean,
  sprinting_now: boolean,
  delta_seconds: number,
  out: IFootstepEvent = createFootstepEvent(),
): FootstepEventKind {
  out.kind = "none";
  const delta: number = Math.min(Math.max(0, delta_seconds), MAX_FOOTSTEP_STEP_SECONDS);
  const [vx, vy, vz] = velocity;
  if (vy !== 0) {
    state.airborne_seconds += delta;
    state.grounded_seconds = 0;
    state.fall_speed = Math.max(state.fall_speed, -vy);
    return out.kind;
  }
  const fell: boolean = state.airborne_seconds >= LANDING_MIN_AIR_SECONDS && state.fall_speed >= LANDING_MIN_FALL_SPEED;
  const fall_speed: number = state.fall_speed;
  state.airborne_seconds = 0;
  state.fall_speed = 0;
  state.grounded_seconds += delta;
  if (fell) {
    out.kind = "land";
    out.impact = Math.min(1, (fall_speed - LANDING_MIN_FALL_SPEED) / (LANDING_HARD_FALL_SPEED - LANDING_MIN_FALL_SPEED));
    state.phase = 0; // the landing was a footfall: the next comes half a cycle on
    return out.kind;
  }

  const clip: MovementAnimationClipId = getDesiredMovementAnimation(velocity, state.clip, crouching, sprinting_now);
  state.clip = clip;
  const cadence = FOOTSTEP_CADENCES[clip];
  if (!cadence) {
    state.phase = FOOTSTEP_START_PHASE; // standing still: the next stride starts afresh
    return out.kind;
  }
  if (state.grounded_seconds < FOOTSTEP_MIN_GROUNDED_SECONDS) {
    return out.kind;
  }
  const rate: number = locomotionPlaybackRate(cadence.ground_speed, Math.hypot(vx, vz));
  const before: number = state.phase;
  let after: number = before + (delta * rate) / cadence.cycle_seconds;
  const struck: boolean = (before < 0.5 && after >= 0.5) || after >= 1;
  after -= Math.floor(after);
  state.phase = after;
  if (struck) {
    out.kind = "step";
    out.loudness = cadence.loudness;
  }
  return out.kind;
}
