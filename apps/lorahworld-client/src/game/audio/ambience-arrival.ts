// ambience-arrival.ts
//
// The soundscape coming up with the view as the player arrives in a world
// (`world-arrival/`): held silent under the loading screen — the bed starts
// as soon as the world's clock is known, which is before the world is on
// screen — then swelling to the player's own volume as the loading screen
// fades, instead of the wind and the birds starting at full volume over
// the title screen. One gain between the ambience bus and the low-pass,
// on the audio clock, so nothing is stepped per frame. Pure over the
// structural Web Audio slice.

import type { ILiveAudioParam } from "./live-audio-api";

/** How long the ambience takes to swell to full on arrival (to within 5%). */
export const AMBIENCE_ARRIVAL_SWELL_SECONDS = 3 as const satisfies number;

/** How quickly it comes back when the arrival is cut off (leaving the game). */
export const AMBIENCE_ARRIVAL_RELEASE_SECONDS = 0.2 as const satisfies number;

/** Silence the ambience at `now`, until the arrival swells it. */
export function holdAmbience(param: ILiveAudioParam, now: number): void {
  param.value = 0;
  param.setValueAtTime(0, now);
}

/** Bring the ambience up to full over `seconds` from `now`. */
export function swellAmbience(param: ILiveAudioParam, now: number, seconds: number = AMBIENCE_ARRIVAL_SWELL_SECONDS): void {
  // A target glide covers 95% of the way in three time constants
  param.setTargetAtTime(1, now, seconds / 3);
}
