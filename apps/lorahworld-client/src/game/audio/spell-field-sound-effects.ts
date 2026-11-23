// spell-field-sound-effects.ts
//
// The sounds of the third wave of spells (see `spell-sound-effects.ts` for
// the great strikes and `spell-leap-sound-effects.ts` for the leaping
// ones): a wave crashing over everything in front of the caster, the deep
// hum of a gravity well drawing in, a shower of falling stars or hail
// chiming down, roots creaking up out of the ground and a battle hymn's
// rousing chord. Synth recipes like the rest, spread into the registry in
// sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** These spells' sound ids (members of `SoundEffectId`). */
export type FieldSpellSoundEffectId =
  | "wave_crash"
  | "gravity_hum"
  | "star_shower"
  | "roots_creak"
  | "hymn_chord";

export const FIELD_SPELL_SOUND_EFFECTS = {
  // Tidal Wave: a surge swelling up — low-passed noise opening as it rises —
  // then breaking in a hiss of spray, a low thud of water underneath.
  wave_crash: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 300, end_hz: 1800 },
        filter_q: 0.7,
        duration_seconds: 0.45,
        attack_seconds: 0.3,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 3000, end_hz: 1200 },
        filter_q: 0.6,
        delay_seconds: 0.32,
        duration_seconds: 0.6,
        attack_seconds: 0.02,
        peak_gain: 0.22,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 110, end_hz: 55 },
        delay_seconds: 0.3,
        duration_seconds: 0.4,
        attack_seconds: 0.01,
        peak_gain: 0.16,
      },
    ],
  },

  // Gravity Well: a deep, falling hum with a beating second tone — the air
  // itself drawn down into a point — and a hollow whoosh rushing inward.
  gravity_hum: {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 140, end_hz: 45 },
        duration_seconds: 0.9,
        attack_seconds: 0.05,
        peak_gain: 0.24,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 147, end_hz: 48 },
        duration_seconds: 0.9,
        attack_seconds: 0.05,
        peak_gain: 0.1,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2400, end_hz: 300 },
        filter_q: 1.8,
        duration_seconds: 0.6,
        attack_seconds: 0.15,
        peak_gain: 0.16,
      },
    ],
  },

  // Starfall and Hailstorm: bright chimes tumbling down one after another
  // over a faint rush of falling air.
  star_shower: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 4000, end_hz: 1500 },
        filter_q: 1.2,
        duration_seconds: 1.0,
        attack_seconds: 0.2,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 1760, end_hz: 1320 },
        duration_seconds: 0.35,
        attack_seconds: 0.005,
        peak_gain: 0.12,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 1480, end_hz: 1110 },
        delay_seconds: 0.18,
        duration_seconds: 0.35,
        attack_seconds: 0.005,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 1175, end_hz: 880 },
        delay_seconds: 0.36,
        duration_seconds: 0.4,
        attack_seconds: 0.005,
        peak_gain: 0.09,
      },
    ],
  },

  // Entangling Roots: wood creaking and straining — a slow, rough sawtooth
  // groan — under the rustle and crack of earth breaking open.
  roots_creak: {
    layers: [
      {
        kind: "tone",
        waveform: "sawtooth",
        frequency: { start_hz: 95, end_hz: 140 },
        duration_seconds: 0.55,
        attack_seconds: 0.08,
        peak_gain: 0.08,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 900, end_hz: 2200 },
        filter_q: 1.4,
        duration_seconds: 0.5,
        attack_seconds: 0.06,
        peak_gain: 0.18,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 700, end_hz: 150 },
        filter_q: 0.8,
        duration_seconds: 0.25,
        attack_seconds: 0.005,
        peak_gain: 0.2,
      },
    ],
  },

  // Battle Hymn: a bright major chord rung out together — root, third and
  // fifth on warm triangles — swelling a moment before it fades.
  hymn_chord: {
    layers: [
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 392, end_hz: 392 },
        duration_seconds: 0.9,
        attack_seconds: 0.08,
        peak_gain: 0.12,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 494, end_hz: 494 },
        delay_seconds: 0.04,
        duration_seconds: 0.86,
        attack_seconds: 0.08,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 587, end_hz: 587 },
        delay_seconds: 0.08,
        duration_seconds: 0.82,
        attack_seconds: 0.08,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 784, end_hz: 784 },
        delay_seconds: 0.12,
        duration_seconds: 0.7,
        attack_seconds: 0.06,
        peak_gain: 0.05,
      },
    ],
  },
} as const satisfies Record<FieldSpellSoundEffectId, SoundEffectDefinition>;
