// music-intensity.ts
//
// How hard the music should be playing, as one number in [0, 1] eased
// toward the danger: it rises within a second or so when a fight starts
// and lets go slowly when it ends (a few bars of battle, then stirring,
// then calm — not snapping back to the meadow mid-swing). The tier the
// arrangement plays follows it with a little hysteresis either side of
// each threshold, so a monster hovering at the edge of its reach does not
// flip the drums in and out. Pure.

import type { MusicTier } from "./themes/MusicThemeDefinition";

/** Seconds the intensity takes to rise (to ~63% of a jump), and to fall. */
export const MUSIC_INTENSITY_RISE_SECONDS = 0.6 as const satisfies number;
export const MUSIC_INTENSITY_FALL_SECONDS = 6 as const satisfies number;

/** The intensity a tier comes in at, and the one it lets go below. */
export const MUSIC_TIER_THRESHOLDS = {
  stirring: { enter: 0.3, leave: 0.22 },
  battle: { enter: 0.7, leave: 0.55 },
} as const satisfies Record<Exclude<MusicTier, "calm">, { enter: number; leave: number }>;

/** Ease `current` toward `target` over `delta` seconds (rising quickly, falling slowly). */
export function stepMusicIntensity(current: number, target: number, delta: number): number {
  const goal: number = Math.min(1, Math.max(0, target));
  const seconds: number = goal > current ? MUSIC_INTENSITY_RISE_SECONDS : MUSIC_INTENSITY_FALL_SECONDS;
  const share: number = 1 - Math.exp(-Math.max(0, delta) / seconds);
  return current + (goal - current) * share;
}

/** The tier at `intensity`, holding the previous one inside its hysteresis band. */
export function resolveMusicTier(previous: MusicTier, intensity: number): MusicTier {
  const { stirring, battle } = MUSIC_TIER_THRESHOLDS;
  if (intensity >= battle.enter || (previous === "battle" && intensity >= battle.leave)) {
    return "battle";
  }
  if (intensity >= stirring.enter || (previous !== "calm" && intensity >= stirring.leave)) {
    return "stirring";
  }
  return "calm";
}
