// audio-bus-volumes.ts
//
// Applying the sound settings to the audio graph's buses: the master gain
// (over a fixed headroom, so many effects at once stay clear of clipping),
// the ambience bus, the effects bus and the music bus. A change glides over a few
// hundredths of a second, so dragging a slider is heard smoothly without
// zipper noise; the first application (building the graph) is immediate.
// Pure over the structural Web Audio slice.

import type { IAudioBusGains } from "@/lib/AudioSettings";
import type { ILiveAudioParam } from "./live-audio-api";

/** Applied over the master volume setting: the graph's headroom. */
export const MASTER_HEADROOM = 0.5 as const satisfies number;

/** The time constant a volume change glides with, in seconds. */
export const VOLUME_GLIDE_SECONDS = 0.04 as const satisfies number;

export interface IAudioBusParams {
  master: ILiveAudioParam;
  ambience: ILiveAudioParam;
  effects: ILiveAudioParam;
  music: ILiveAudioParam;
}

function setGain(param: ILiveAudioParam, value: number, now: number, immediate: boolean): void {
  if (immediate) {
    param.value = value;
    param.setValueAtTime(value, now);
  } else {
    param.setTargetAtTime(value, now, VOLUME_GLIDE_SECONDS);
  }
}

/** Set the buses to the settings' gains at `now` (gliding unless `immediate`). */
export function applyAudioBusGains(
  params: IAudioBusParams,
  gains: IAudioBusGains,
  now: number,
  immediate: boolean = false,
): void {
  setGain(params.master, MASTER_HEADROOM * gains.master, now, immediate);
  setGain(params.ambience, gains.ambience, now, immediate);
  setGain(params.effects, gains.effects, now, immediate);
  setGain(params.music, gains.music, now, immediate);
}
