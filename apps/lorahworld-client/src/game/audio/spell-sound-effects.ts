// spell-sound-effects.ts
//
// The sounds of spells that work without a projectile (see
// `hooks/useHandleSpellEffectEvents.ts`, which plays them when a
// `spellEffectPlayed` lands near the listener): a crack of thunder, a roar
// of flame, a swirl of wind or water, the ground's rumble, a chime of frost
// and the shimmer of a buff or an aura. Synth recipes like the rest, spread
// into the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The spell effect sounds' ids (members of `SoundEffectId`). */
export type SpellSoundEffectId =
  | "thunder_crack"
  | "flame_roar"
  | "vortex_swirl"
  | "ground_rumble"
  | "frost_chime"
  | "buff_shimmer";

export const SPELL_SOUND_EFFECTS = {
  // Judradjim: a split-second, bright crack of broadband noise, then the
  // boom rolling away low — a sine thud under a long low-passed rumble.
  thunder_crack: {
    layers: [
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 1800, end_hz: 600 },
        filter_q: 0.7,
        duration_seconds: 0.12,
        attack_seconds: 0.002,
        peak_gain: 0.42,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 110, end_hz: 38 },
        delay_seconds: 0.02,
        duration_seconds: 0.5,
        attack_seconds: 0.01,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 900, end_hz: 120 },
        filter_q: 0.9,
        delay_seconds: 0.06,
        duration_seconds: 0.85,
        attack_seconds: 0.08,
        peak_gain: 0.26,
      },
    ],
  },

  // Hellfire: a whoomph of flame bursting up — a low-passed noise swell
  // opening as it rises, a falling growl under it and a crackle on top.
  flame_roar: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 300, end_hz: 2200 },
        filter_q: 1.2,
        duration_seconds: 0.7,
        attack_seconds: 0.08,
        peak_gain: 0.34,
      },
      {
        kind: "tone",
        waveform: "sawtooth",
        frequency: { start_hz: 90, end_hz: 55 },
        duration_seconds: 0.55,
        attack_seconds: 0.05,
        peak_gain: 0.08,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 3500, end_hz: 6000 },
        filter_q: 1.5,
        delay_seconds: 0.15,
        duration_seconds: 0.5,
        attack_seconds: 0.03,
        peak_gain: 0.08,
      },
    ],
  },

  // Maelstrom and Waldgose: air or water drawn round in a whirl — a
  // resonant band of noise sweeping up then back down, a hollow low tone.
  vortex_swirl: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 400, end_hz: 1600 },
        filter_q: 3,
        duration_seconds: 0.45,
        attack_seconds: 0.12,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1600, end_hz: 500 },
        filter_q: 3,
        delay_seconds: 0.35,
        duration_seconds: 0.5,
        attack_seconds: 0.08,
        peak_gain: 0.24,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 140, end_hz: 90 },
        duration_seconds: 0.8,
        attack_seconds: 0.2,
        peak_gain: 0.08,
      },
    ],
  },

  // Earthquake: the ground heaving — a deep sine shudder over a long,
  // dark rumble of low-passed noise, and a gravelly scatter late on.
  ground_rumble: {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 70, end_hz: 32 },
        duration_seconds: 0.9,
        attack_seconds: 0.04,
        peak_gain: 0.34,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 450, end_hz: 90 },
        filter_q: 1,
        duration_seconds: 0.95,
        attack_seconds: 0.06,
        peak_gain: 0.3,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1400, end_hz: 700 },
        filter_q: 1.4,
        delay_seconds: 0.25,
        duration_seconds: 0.4,
        attack_seconds: 0.02,
        peak_gain: 0.1,
      },
    ],
  },

  // Frost Nova and Blizzard: ice ringing out — two glassy triangle chimes
  // a major sixth apart, the second late, over a cold breath of noise.
  frost_chime: {
    layers: [
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 1760, end_hz: 1720 },
        duration_seconds: 0.5,
        attack_seconds: 0.005,
        peak_gain: 0.16,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 2960, end_hz: 2900 },
        delay_seconds: 0.08,
        duration_seconds: 0.45,
        attack_seconds: 0.005,
        peak_gain: 0.1,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 4000, end_hz: 2400 },
        filter_q: 0.8,
        duration_seconds: 0.6,
        attack_seconds: 0.05,
        peak_gain: 0.12,
      },
    ],
  },

  // A buff or an aura settling on someone: a soft rising sine shimmer, a
  // brighter one a little after, and a sparkle of airy noise — gentler and
  // airier than the heal chime.
  buff_shimmer: {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 660, end_hz: 1320 },
        duration_seconds: 0.4,
        attack_seconds: 0.06,
        peak_gain: 0.16,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 990, end_hz: 1980 },
        delay_seconds: 0.1,
        duration_seconds: 0.4,
        attack_seconds: 0.06,
        peak_gain: 0.12,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 3000, end_hz: 7000 },
        filter_q: 0.7,
        duration_seconds: 0.5,
        attack_seconds: 0.12,
        peak_gain: 0.1,
      },
    ],
  },
} as const satisfies Record<SpellSoundEffectId, SoundEffectDefinition>;
