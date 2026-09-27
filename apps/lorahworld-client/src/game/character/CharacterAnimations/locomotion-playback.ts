// locomotion-playback.ts
//
// How a locomotion clip (one with a `groundSpeed`, see AnimationClipConfig)
// is played for a character moving at a given speed: faster or slower than
// authored so the stride keeps up with the ground the character covers, and
// starting in step with the clip it takes over from. Pure, so the animation
// controller's playback rules are unit-tested without a mixer.

/**
 * Slowest a locomotion clip plays: a character easing off (or accelerating
 * through) a clip's speed band would otherwise wade through it in slow
 * motion.
 */
export const MIN_LOCOMOTION_PLAYBACK_RATE = 0.5 as const satisfies number;

/**
 * Fastest a locomotion clip plays: past this the legs blur into a frantic
 * scurry, so a character faster still (a big Speed stat) lets the feet
 * slide a little instead.
 */
export const MAX_LOCOMOTION_PLAYBACK_RATE = 1.75 as const satisfies number;

/**
 * The playback rate (the action's `timeScale`) for a clip drawn for
 * `groundSpeed` shown on a character moving at `horizontalSpeed`: 1 at the
 * clip's own speed, proportionally faster or slower around it, clamped to
 * the range above. A clip without a ground speed (idle, a jump, a swing)
 * always plays at 1, as does any non-finite input.
 */
export function locomotionPlaybackRate(
  groundSpeed: number | undefined,
  horizontalSpeed: number,
): number {
  if (
    groundSpeed === undefined ||
    !Number.isFinite(groundSpeed) ||
    groundSpeed <= 0 ||
    !Number.isFinite(horizontalSpeed)
  ) {
    return 1;
  }
  return Math.min(
    MAX_LOCOMOTION_PLAYBACK_RATE,
    Math.max(MIN_LOCOMOTION_PLAYBACK_RATE, horizontalSpeed / groundSpeed),
  );
}

/**
 * Where to start a locomotion clip that takes over from another one mid
 * stride (a walk breaking into a run, a run into a sprint): at the same
 * fraction of its cycle as the outgoing clip had reached. Every locomotion
 * clip starts with the left foot planted in front, so the two clips agree
 * on which foot is down through the crossfade instead of scissoring the
 * legs past each other.
 */
export function locomotionPhaseTime(
  fromTime: number,
  fromDuration: number,
  toDuration: number,
): number {
  if (
    !Number.isFinite(fromTime) ||
    !(fromDuration > 0) ||
    !(toDuration > 0) ||
    !Number.isFinite(fromDuration) ||
    !Number.isFinite(toDuration)
  ) {
    return 0;
  }
  const cycles: number = fromTime / fromDuration;
  const phase: number = cycles - Math.floor(cycles);
  return phase * toDuration;
}
