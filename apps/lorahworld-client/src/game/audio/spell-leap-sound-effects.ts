// spell-leap-sound-effects.ts
//
// The sounds of the spells that leap (see `spell-sound-effects.ts` for the
// rest): Chain Lightning's bolt snapping from foe to foe and Blink's pop
// out of one place and into another. Synth recipes like the rest, spread
// into the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The leaping spells' sound ids (members of `SoundEffectId`). */
export type LeapSpellSoundEffectId = "chain_zap" | "blink_pop";

export const LEAP_SPELL_SOUND_EFFECTS = {
  // Chain Lightning: a crackle of electricity snapping three times in
  // quick succession — sharp high-passed bursts over a buzzing square tone
  // falling away, lighter than Judradjim's thunder.
  chain_zap: {
    layers: [
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 2600, end_hz: 1400 },
        filter_q: 0.8,
        duration_seconds: 0.07,
        attack_seconds: 0.002,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 2400, end_hz: 1200 },
        filter_q: 0.8,
        delay_seconds: 0.09,
        duration_seconds: 0.06,
        attack_seconds: 0.002,
        peak_gain: 0.24,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 2200, end_hz: 1000 },
        filter_q: 0.8,
        delay_seconds: 0.18,
        duration_seconds: 0.06,
        attack_seconds: 0.002,
        peak_gain: 0.18,
      },
      {
        kind: "tone",
        waveform: "square",
        frequency: { start_hz: 220, end_hz: 90 },
        duration_seconds: 0.32,
        attack_seconds: 0.005,
        peak_gain: 0.06,
      },
    ],
  },

  // Blink: the air rushing in where the caster stood — a quick upward
  // sweep of band-passed noise — and a soft, bright pop where they appear.
  blink_pop: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 600, end_hz: 3200 },
        filter_q: 2.5,
        duration_seconds: 0.16,
        attack_seconds: 0.02,
        peak_gain: 0.22,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 520, end_hz: 1560 },
        delay_seconds: 0.12,
        duration_seconds: 0.14,
        attack_seconds: 0.004,
        peak_gain: 0.18,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 1560, end_hz: 1480 },
        delay_seconds: 0.16,
        duration_seconds: 0.28,
        attack_seconds: 0.004,
        peak_gain: 0.08,
      },
    ],
  },
} as const satisfies Record<LeapSpellSoundEffectId, SoundEffectDefinition>;
