// ambience-bed-layers.ts
//
// The ambience bed's continuous layers as data: what each one loops (a
// noise buffer, or oscillators), the filters it runs through, and which of
// the mixer's numbers steer its gain and its last filter's cutoff — with
// how quickly it glides to them. A new layer is one more entry here and its
// numbers in the mixer (`ambience-mix.ts`). Pure data.

import type { NoiseColor } from "../noise-buffers";
import type { IAmbienceMix } from "./ambience-mix";

export type AmbienceBedLayerId = "wind" | "whistle" | "rain" | "surf" | "fire" | "fountain" | "drone" | "rumble";

export type AmbienceBedSource =
  | { kind: "noise"; color: NoiseColor; level?: number }
  | { kind: "oscillator"; waveform: "sine" | "triangle"; hz: number; level?: number };

export interface IAmbienceBedFilter {
  type: "lowpass" | "highpass" | "bandpass";
  hz: number;
  q: number;
}

/** The mixer's numbers a layer can be steered by. */
type MixKey = { [K in keyof IAmbienceMix]: IAmbienceMix[K] extends number ? K : never }[keyof IAmbienceMix];

export interface IAmbienceBedLayer {
  sources: readonly AmbienceBedSource[];
  /** In series; the last one's cutoff follows `hz_key` when given. */
  filters: readonly IAmbienceBedFilter[];
  gain_key: MixKey;
  hz_key?: MixKey;
  /** The time constant the layer glides to a new mix with, in seconds. */
  glide_seconds: number;
}

const BUTTERWORTH_Q = Math.SQRT1_2;

export const AMBIENCE_BED_LAYERS: Readonly<Record<AmbienceBedLayerId, IAmbienceBedLayer>> = {
  // Air moving: a broad band of pink noise, rising in pitch as it blows harder
  wind: {
    sources: [{ kind: "noise", color: "pink" }],
    filters: [{ type: "bandpass", hz: 300, q: 0.9 }],
    gain_key: "wind_gain",
    hz_key: "wind_hz",
    glide_seconds: 0.4,
  },
  // The thin whistle over a peak: a narrow, resonant band of white noise
  whistle: {
    sources: [{ kind: "noise", color: "white" }],
    filters: [{ type: "bandpass", hz: 1200, q: 12 }],
    gain_key: "whistle_gain",
    hz_key: "whistle_hz",
    glide_seconds: 0.6,
  },
  // Rain's hiss: pink noise with the rumble cut, its top closed under a roof
  rain: {
    sources: [{ kind: "noise", color: "pink" }],
    filters: [
      { type: "highpass", hz: 350, q: BUTTERWORTH_Q },
      { type: "lowpass", hz: 5000, q: BUTTERWORTH_Q },
    ],
    gain_key: "rain_gain",
    hz_key: "rain_hz",
    glide_seconds: 0.35,
  },
  // Breakers: brown noise brightening as each wave crashes
  surf: {
    sources: [{ kind: "noise", color: "brown" }],
    filters: [{ type: "lowpass", hz: 600, q: BUTTERWORTH_Q }],
    gain_key: "surf_gain",
    hz_key: "surf_hz",
    glide_seconds: 0.15,
  },
  // A campfire's low roar under its crackles
  fire: {
    sources: [{ kind: "noise", color: "brown" }],
    filters: [{ type: "lowpass", hz: 600, q: BUTTERWORTH_Q }],
    gain_key: "fire_gain",
    glide_seconds: 0.3,
  },
  // A fountain's babble: bright noise with the rumble cut, in a band that
  // burbles up and down as the water plays
  fountain: {
    sources: [
      { kind: "noise", color: "white", level: 0.55 },
      { kind: "noise", color: "pink", level: 0.45 },
    ],
    filters: [
      { type: "highpass", hz: 600, q: BUTTERWORTH_Q },
      { type: "bandpass", hz: 2000, q: 1.1 },
    ],
    gain_key: "fountain_gain",
    hz_key: "fountain_hz",
    glide_seconds: 0.08,
  },
  // A cave's drone: two low tones beating slowly over a deep breath of noise
  drone: {
    sources: [
      { kind: "oscillator", waveform: "sine", hz: 55, level: 0.45 },
      { kind: "oscillator", waveform: "sine", hz: 55.4, level: 0.45 },
      { kind: "oscillator", waveform: "triangle", hz: 82.6, level: 0.12 },
      { kind: "noise", color: "brown", level: 0.5 },
    ],
    filters: [{ type: "lowpass", hz: 240, q: BUTTERWORTH_Q }],
    gain_key: "drone_gain",
    glide_seconds: 1.2,
  },
  // The muffled rumble under water
  rumble: {
    sources: [{ kind: "noise", color: "brown" }],
    filters: [{ type: "lowpass", hz: 160, q: BUTTERWORTH_Q }],
    gain_key: "rumble_gain",
    glide_seconds: 0.12,
  },
};

export const AMBIENCE_BED_LAYER_IDS = Object.keys(AMBIENCE_BED_LAYERS) as readonly AmbienceBedLayerId[];

/** How quickly the low-pass over everything closes and opens on a plunge, in seconds. */
export const MUFFLE_GLIDE_SECONDS = 0.08 as const satisfies number;
