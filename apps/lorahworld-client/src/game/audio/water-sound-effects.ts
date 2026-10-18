// water-sound-effects.ts
//
// The water sounds (see `world/water/`) — the plunge of a body falling in
// and the slosh of wading — as synth recipes like the rest, spread into
// the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The water sound effects' ids (members of `SoundEffectId`). */
export type WaterSoundEffectId = "splash" | "wade";

export const WATER_SOUND_EFFECTS = {
  // Something heavy dropping in: a burst of bright noise falling away into
  // a low gulp of displaced water, and the patter of the spray landing.
  splash: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2600, end_hz: 700 },
        filter_q: 0.8,
        duration_seconds: 0.32,
        attack_seconds: 0.004,
        peak_gain: 0.34,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 260, end_hz: 90 },
        duration_seconds: 0.22,
        attack_seconds: 0.01,
        peak_gain: 0.18,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 3200, end_hz: 5200 },
        filter_q: 0.7,
        delay_seconds: 0.12,
        duration_seconds: 0.3,
        attack_seconds: 0.02,
        peak_gain: 0.12,
      },
    ],
  },

  // A step through the shallows: a soft, short slosh of low-passed noise.
  wade: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 1800, end_hz: 600 },
        filter_q: 1.1,
        duration_seconds: 0.16,
        attack_seconds: 0.02,
        peak_gain: 0.14,
      },
    ],
  },
} as const satisfies Record<WaterSoundEffectId, SoundEffectDefinition>;
