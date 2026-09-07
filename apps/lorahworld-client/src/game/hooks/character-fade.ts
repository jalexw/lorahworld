// character-fade.ts
//
// The pure math behind a character model fading in and out (see
// useCharacterOpacityFade.ts): a linear progress value in [0, 1] that moves
// toward its target at a rate set by the fade's duration, and the eased
// opacity read off it. Kept free of Three.js so it can be unit-tested.

/** How long a character takes to fade in after spawning, in seconds. */
export const CHARACTER_SPAWN_FADE_IN_SECONDS = 0.75;

/**
 * How long a dead character takes to fade out, in seconds. Slower than the
 * spawn fade so the death reads as the body dissolving rather than popping
 * away — and long enough for the local player to see what killed them.
 */
export const CHARACTER_DEATH_FADE_OUT_SECONDS = 1.5;

export interface CharacterFadeDurations {
  /** Seconds for the progress to travel from 0 to 1. */
  fadeInSeconds: number;
  /** Seconds for the progress to travel from 1 to 0. */
  fadeOutSeconds: number;
}

/**
 * Advance a fade's linear progress toward `target` (1 = fully visible,
 * 0 = fully hidden) by `deltaSeconds` of frame time. A fade that reverses
 * midway continues from where it was, so a player killed while still
 * materializing dissolves from their current translucency instead of
 * snapping to opaque first.
 */
export function advanceCharacterFadeProgress(
  progress: number,
  target: 0 | 1,
  deltaSeconds: number,
  { fadeInSeconds, fadeOutSeconds }: CharacterFadeDurations,
): number {
  const clamped: number = Math.min(Math.max(progress, 0), 1);
  if (clamped === target || deltaSeconds <= 0) {
    return clamped;
  }
  if (target === 1) {
    if (fadeInSeconds <= 0) {
      return 1;
    }
    return Math.min(clamped + deltaSeconds / fadeInSeconds, 1);
  }
  if (fadeOutSeconds <= 0) {
    return 0;
  }
  return Math.max(clamped - deltaSeconds / fadeOutSeconds, 0);
}

/**
 * The opacity to draw for a fade progress: smoothstep-eased so both ends of
 * a fade settle gently instead of cutting off.
 */
export function characterFadeOpacity(progress: number): number {
  const t: number = Math.min(Math.max(progress, 0), 1);
  return t * t * (3 - 2 * t);
}
