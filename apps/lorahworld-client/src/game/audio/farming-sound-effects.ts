// farming-sound-effects.ts
//
// The farming sounds (see @lorahworld/common/Farming) — tilling, sowing and
// harvesting — as synth recipes like the rest, spread into the registry in
// sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The farming sound effects' ids (members of `SoundEffectId`). */
export type FarmingSoundEffectId = "till_soil" | "plant_seed" | "harvest";

export const FARMING_SOUND_EFFECTS = {
  // A hoe turning the ground: two scrapes of low-passed noise through the
  // soil, the second a touch brighter, over a dull thud of the blade.
  till_soil: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 1600, end_hz: 300 },
        filter_q: 0.9,
        duration_seconds: 0.14,
        attack_seconds: 0.01,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 900, end_hz: 400 },
        filter_q: 1.5,
        delay_seconds: 0.08,
        duration_seconds: 0.12,
        attack_seconds: 0.01,
        peak_gain: 0.16,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 120, end_hz: 70 },
        duration_seconds: 0.1,
        attack_seconds: 0.005,
        peak_gain: 0.12,
      },
    ],
  },

  // Sowing seeds: two soft pats of earth pressed down, and the faintest
  // rising note — something planted.
  plant_seed: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 700, end_hz: 250 },
        filter_q: 0.8,
        duration_seconds: 0.08,
        attack_seconds: 0.005,
        peak_gain: 0.2,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 650, end_hz: 220 },
        filter_q: 0.8,
        delay_seconds: 0.1,
        duration_seconds: 0.08,
        attack_seconds: 0.005,
        peak_gain: 0.16,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 330, end_hz: 392 },
        delay_seconds: 0.12,
        duration_seconds: 0.15,
        attack_seconds: 0.01,
        peak_gain: 0.06,
      },
    ],
  },

  // Bringing in a harvest (a ripe crop, a full hive): a crisp rustle of
  // stalks or wax, then two bright notes a fifth apart — a small reward.
  harvest: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2400, end_hz: 900 },
        filter_q: 1.4,
        duration_seconds: 0.18,
        attack_seconds: 0.01,
        peak_gain: 0.28,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 523.25, end_hz: 523.25 },
        delay_seconds: 0.06,
        duration_seconds: 0.16,
        attack_seconds: 0.01,
        peak_gain: 0.14,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 783.99, end_hz: 783.99 },
        delay_seconds: 0.14,
        duration_seconds: 0.26,
        attack_seconds: 0.01,
        peak_gain: 0.14,
      },
    ],
  },
} as const satisfies Record<FarmingSoundEffectId, SoundEffectDefinition>;
