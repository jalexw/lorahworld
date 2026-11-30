// fishing-sound-effects.ts
//
// The angler's sounds (see @lorahworld/common/Fishing) — the swish of a
// cast and the reel's zip as the line runs out, the plop of the float
// landing, the splash of a fish biting, the reel's ratchet winding in,
// a happy splash and chime for a catch and a falling sigh for one that got
// away — as synth recipes like the rest, spread into the registry in
// sound-effects.ts.

import type { SoundEffectDefinition, SoundEffectLayer } from "./SoundEffectDefinition";

/** The fishing sound effects' ids (members of `SoundEffectId`). */
export type FishingSoundEffectId =
  | "fishing_cast"
  | "float_plop"
  | "fish_bite"
  | "fishing_reel"
  | "fish_caught"
  | "fish_escaped";

/** Seconds between the clicks of the reel's ratchet. */
const RATCHET_INTERVAL_SECONDS = 0.045;

/** The reel's ratchet: `clicks` short bright ticks one after another. */
function ratchet(clicks: number, from_seconds: number = 0): SoundEffectLayer[] {
  return Array.from({ length: clicks }, (_, i): SoundEffectLayer => ({
    kind: "tone",
    waveform: "square",
    frequency: { start_hz: 2600, end_hz: 2100 },
    delay_seconds: from_seconds + i * RATCHET_INTERVAL_SECONDS,
    duration_seconds: 0.018,
    attack_seconds: 0.002,
    peak_gain: 0.035,
  }));
}

/** A bright little note of the catch's chime. */
function chime(hz: number, delay_seconds: number): SoundEffectLayer {
  return {
    kind: "tone",
    waveform: "sine",
    frequency: { start_hz: hz, end_hz: hz * 0.995 },
    delay_seconds,
    duration_seconds: 0.32,
    attack_seconds: 0.008,
    peak_gain: 0.12,
  };
}

export const FISHING_SOUND_EFFECTS = {
  // The rod whipped forward: a rising swish of air, then the reel's quick
  // zip as the line runs out after the float
  fishing_cast: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 700, end_hz: 2600 },
        filter_q: 1.3,
        duration_seconds: 0.22,
        attack_seconds: 0.05,
        peak_gain: 0.36,
      },
      {
        kind: "tone",
        waveform: "sawtooth",
        frequency: { start_hz: 1400, end_hz: 900 },
        delay_seconds: 0.08,
        duration_seconds: 0.28,
        attack_seconds: 0.02,
        peak_gain: 0.04,
      },
    ],
  },

  // The float dropping onto the water: a small round plop and a spatter
  float_plop: {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 620, end_hz: 190 },
        duration_seconds: 0.12,
        attack_seconds: 0.004,
        peak_gain: 0.2,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 2400, end_hz: 700 },
        duration_seconds: 0.1,
        attack_seconds: 0.003,
        peak_gain: 0.1,
      },
    ],
  },

  // A fish taking the bait: the float yanked under with a sharp splash,
  // twice — a tug, then a stronger one
  fish_bite: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2200, end_hz: 800 },
        filter_q: 0.9,
        duration_seconds: 0.12,
        attack_seconds: 0.003,
        peak_gain: 0.22,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 380, end_hz: 140 },
        duration_seconds: 0.1,
        attack_seconds: 0.003,
        peak_gain: 0.16,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2600, end_hz: 700 },
        filter_q: 0.9,
        delay_seconds: 0.16,
        duration_seconds: 0.16,
        attack_seconds: 0.003,
        peak_gain: 0.3,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 420, end_hz: 120 },
        delay_seconds: 0.16,
        duration_seconds: 0.14,
        attack_seconds: 0.003,
        peak_gain: 0.2,
      },
    ],
  },

  // Winding the line in: the reel's ratchet clicking round
  fishing_reel: {
    layers: ratchet(8),
  },

  // A catch landed: it breaks the water with a splash, and a bright
  // rising chime says well done
  fish_caught: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2800, end_hz: 900 },
        filter_q: 0.8,
        duration_seconds: 0.24,
        attack_seconds: 0.004,
        peak_gain: 0.26,
      },
      ...ratchet(4),
      chime(784, 0.14),
      chime(988, 0.24),
      chime(1319, 0.34),
    ],
  },

  // It got away: a soft falling sigh
  fish_escaped: {
    layers: [
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 520, end_hz: 300 },
        duration_seconds: 0.34,
        attack_seconds: 0.03,
        peak_gain: 0.1,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 1500, end_hz: 500 },
        duration_seconds: 0.12,
        attack_seconds: 0.005,
        peak_gain: 0.08,
      },
    ],
  },
} as const satisfies Record<FishingSoundEffectId, SoundEffectDefinition>;
