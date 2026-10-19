// sword-strike-sound-effects.ts
//
// The sounds of the sword's strikes — its slash and the swordsmanship
// techniques — timed to their clips (see strike-sound-effects.ts).

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The sword strikes' sound effects' ids. */
export type SwordStrikeSoundEffectId =
  | "sword_slash"
  | "sword_thrust"
  | "crushing_blow"
  | "whirlwind";

export const SWORD_STRIKE_SOUND_EFFECTS = {
  // A blade cutting the air: a quick, bright band-passed whoosh falling
  // through the cut (0.13 s in), and a faint ring of steel over it.
  sword_slash: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2400, end_hz: 600 },
        filter_q: 1.4,
        delay_seconds: 0.04,
        duration_seconds: 0.18,
        attack_seconds: 0.05,
        peak_gain: 0.5,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 1900, end_hz: 1500 },
        delay_seconds: 0.1,
        duration_seconds: 0.16,
        attack_seconds: 0.005,
        peak_gain: 0.05,
      },
    ],
  },

  // A lunge: a sharp, short swish of the point driven ahead and the thump
  // of the leading foot landing (the lunge is 0.15 s in).
  sword_thrust: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 3000, end_hz: 1100 },
        filter_q: 1.8,
        delay_seconds: 0.07,
        duration_seconds: 0.11,
        attack_seconds: 0.03,
        peak_gain: 0.45,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 500, end_hz: 140 },
        filter_q: 0.8,
        delay_seconds: 0.14,
        duration_seconds: 0.08,
        attack_seconds: 0.004,
        peak_gain: 0.22,
      },
    ],
  },

  // The sword hauled up and brought down hard: a slow rising whoosh, then
  // a heavy thud as it lands (0.32 s in).
  crushing_blow: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 700, end_hz: 1500 },
        filter_q: 1.2,
        delay_seconds: 0.18,
        duration_seconds: 0.16,
        attack_seconds: 0.1,
        peak_gain: 0.4,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 600, end_hz: 110 },
        filter_q: 0.9,
        delay_seconds: 0.32,
        duration_seconds: 0.16,
        attack_seconds: 0.004,
        peak_gain: 0.4,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 120, end_hz: 50 },
        delay_seconds: 0.32,
        duration_seconds: 0.18,
        attack_seconds: 0.004,
        peak_gain: 0.22,
      },
    ],
  },

  // A full turn with the blade out: a long whoosh that swells twice as the
  // blade comes round, from the unwinding (0.12 s) to the full turn (0.6 s).
  whirlwind: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1800, end_hz: 700 },
        filter_q: 1.3,
        delay_seconds: 0.1,
        duration_seconds: 0.26,
        attack_seconds: 0.08,
        peak_gain: 0.42,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1600, end_hz: 500 },
        filter_q: 1.3,
        delay_seconds: 0.34,
        duration_seconds: 0.3,
        attack_seconds: 0.08,
        peak_gain: 0.42,
      },
    ],
  },
} as const satisfies Record<SwordStrikeSoundEffectId, SoundEffectDefinition>;
