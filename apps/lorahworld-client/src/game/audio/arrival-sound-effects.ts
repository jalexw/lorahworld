// arrival-sound-effects.ts
//
// The chime of arriving in a world (`world-arrival/`), played as the
// loading screen fades off the view, as a synth recipe like the rest,
// spread into the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The arrival's sound effect ids (members of `SoundEffectId`). */
export type ArrivalSoundEffectId = "world_arrival";

export const ARRIVAL_SOUND_EFFECTS = {
  // Coming into the world: a soft breath of air rising under a warm low
  // tone, and three gentle bell notes climbing an open D chord over it, the
  // last ringing on with a faint shimmer — softer and slower than the
  // level-up's bright arpeggio.
  world_arrival: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 700, end_hz: 2600 },
        filter_q: 0.7,
        duration_seconds: 0.95,
        attack_seconds: 0.45,
        peak_gain: 0.05,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 146.83, end_hz: 146.83 },
        delay_seconds: 0.04,
        duration_seconds: 0.92,
        attack_seconds: 0.3,
        peak_gain: 0.08,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 587.33, end_hz: 587.33 },
        delay_seconds: 0.12,
        duration_seconds: 0.55,
        attack_seconds: 0.012,
        peak_gain: 0.12,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 880, end_hz: 880 },
        delay_seconds: 0.26,
        duration_seconds: 0.55,
        attack_seconds: 0.012,
        peak_gain: 0.11,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 1174.66, end_hz: 1174.66 },
        delay_seconds: 0.4,
        duration_seconds: 0.6,
        attack_seconds: 0.012,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 2349.32, end_hz: 2349.32 },
        delay_seconds: 0.42,
        duration_seconds: 0.55,
        attack_seconds: 0.04,
        peak_gain: 0.03,
      },
    ],
  },
} as const satisfies Record<ArrivalSoundEffectId, SoundEffectDefinition>;
