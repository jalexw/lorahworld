// axe-strike-sound-effects.ts
//
// The sounds of the battleaxe's strikes — its cleave and the axemanship
// techniques — timed to their clips (see strike-sound-effects.ts): lower,
// slower and heavier than the sword's.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The battleaxe strikes' sound effects' ids. */
export type AxeStrikeSoundEffectId =
  | "axe_cleave"
  | "reaping_sweep"
  | "sunder"
  | "earthshaker";

export const AXE_STRIKE_SOUND_EFFECTS = {
  // A battleaxe's chop: a low, heavy whoosh through the swing and a dull
  // chunk as the bit bites (0.24 s in) — deeper and slower than a slash.
  axe_cleave: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1100, end_hz: 260 },
        filter_q: 1.1,
        delay_seconds: 0.1,
        duration_seconds: 0.22,
        attack_seconds: 0.08,
        peak_gain: 0.5,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 800, end_hz: 160 },
        filter_q: 1,
        delay_seconds: 0.24,
        duration_seconds: 0.09,
        attack_seconds: 0.004,
        peak_gain: 0.26,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 160, end_hz: 70 },
        delay_seconds: 0.1,
        duration_seconds: 0.2,
        attack_seconds: 0.05,
        peak_gain: 0.16,
      },
    ],
  },

  // The axe swept flat round the front: one long whoosh carried across the
  // whole sweep (from 0.1 s to 0.32 s), falling as it goes.
  reaping_sweep: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1300, end_hz: 300 },
        filter_q: 1.1,
        delay_seconds: 0.06,
        duration_seconds: 0.34,
        attack_seconds: 0.12,
        peak_gain: 0.52,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 180, end_hz: 80 },
        delay_seconds: 0.1,
        duration_seconds: 0.26,
        attack_seconds: 0.08,
        peak_gain: 0.14,
      },
    ],
  },

  // The hardest blow there is: a rising whoosh as the axe comes down, then
  // a deep thud and the crack of the ground taking the bit (0.36 s in).
  sunder: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 600, end_hz: 1400 },
        filter_q: 1.2,
        delay_seconds: 0.24,
        duration_seconds: 0.13,
        attack_seconds: 0.08,
        peak_gain: 0.36,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 700, end_hz: 80 },
        filter_q: 0.9,
        delay_seconds: 0.36,
        duration_seconds: 0.26,
        attack_seconds: 0.004,
        peak_gain: 0.45,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 95, end_hz: 40 },
        delay_seconds: 0.36,
        duration_seconds: 0.3,
        attack_seconds: 0.005,
        peak_gain: 0.26,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2200, end_hz: 700 },
        filter_q: 2,
        delay_seconds: 0.37,
        duration_seconds: 0.08,
        attack_seconds: 0.003,
        peak_gain: 0.16,
      },
    ],
  },

  // The leap and the landing: a soft swish as the axeman springs, then a
  // boom and a long rumble as the axe is driven into the ground (0.4 s in),
  // with a crack of splitting earth on top.
  earthshaker: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 900, end_hz: 1600 },
        filter_q: 1,
        delay_seconds: 0.06,
        duration_seconds: 0.2,
        attack_seconds: 0.08,
        peak_gain: 0.2,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 500, end_hz: 60 },
        filter_q: 0.8,
        delay_seconds: 0.4,
        duration_seconds: 0.55,
        attack_seconds: 0.005,
        peak_gain: 0.5,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 75, end_hz: 32 },
        delay_seconds: 0.4,
        duration_seconds: 0.5,
        attack_seconds: 0.006,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2000, end_hz: 500 },
        filter_q: 2,
        delay_seconds: 0.42,
        duration_seconds: 0.12,
        attack_seconds: 0.003,
        peak_gain: 0.16,
      },
    ],
  },
} as const satisfies Record<AxeStrikeSoundEffectId, SoundEffectDefinition>;
