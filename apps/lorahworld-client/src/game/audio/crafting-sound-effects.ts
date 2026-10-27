// crafting-sound-effects.ts
//
// The crafting and potion sounds (see @lorahworld/common/Crafting and
// @lorahworld/common/Potions) — making something at hand or at a station,
// brewing a potion at an alchemy table, and drinking one — as synth
// recipes like the rest, spread into the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The crafting sound effects' ids (members of `SoundEffectId`). */
export type CraftingSoundEffectId = "craft_item" | "brew_potion" | "drink_potion";

/** Seconds between the glugs of a draught going down. */
const DRINK_GLUG_INTERVAL_SECONDS = 0.13;

/** One glug: a low, rising pop of liquid through a narrow neck. */
function glug(delay_seconds: number, pitch_hz: number, peak_gain: number) {
  return {
    kind: "tone",
    waveform: "sine",
    frequency: { start_hz: pitch_hz, end_hz: pitch_hz * 1.6 },
    delay_seconds,
    duration_seconds: 0.09,
    attack_seconds: 0.008,
    peak_gain,
  } as const;
}

/** One bubble bursting on a brew: a short, bright upward plip. */
function bubble(delay_seconds: number, pitch_hz: number) {
  return {
    kind: "tone",
    waveform: "sine",
    frequency: { start_hz: pitch_hz, end_hz: pitch_hz * 2.2 },
    delay_seconds,
    duration_seconds: 0.06,
    attack_seconds: 0.004,
    peak_gain: 0.09,
  } as const;
}

export const CRAFTING_SOUND_EFFECTS = {
  // Making something: two wooden knocks of a mallet on the bench — a dull
  // low-passed thump each with a hollow tone under it — and a light clink
  // of a tool set down after.
  craft_item: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 1400, end_hz: 300 },
        filter_q: 1.1,
        duration_seconds: 0.07,
        attack_seconds: 0.003,
        peak_gain: 0.24,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 260, end_hz: 180 },
        duration_seconds: 0.09,
        attack_seconds: 0.003,
        peak_gain: 0.12,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 1300, end_hz: 280 },
        filter_q: 1.1,
        delay_seconds: 0.14,
        duration_seconds: 0.07,
        attack_seconds: 0.003,
        peak_gain: 0.2,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 240, end_hz: 170 },
        delay_seconds: 0.14,
        duration_seconds: 0.09,
        attack_seconds: 0.003,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 1760, end_hz: 1720 },
        delay_seconds: 0.3,
        duration_seconds: 0.18,
        attack_seconds: 0.004,
        peak_gain: 0.06,
      },
    ],
  },

  // Brewing: a simmer of low band-passed noise under a run of bubbles
  // bursting, then a glassy chime as the flask fills — two high sines a
  // sixth apart.
  brew_potion: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 500, end_hz: 900 },
        filter_q: 2.2,
        duration_seconds: 0.5,
        attack_seconds: 0.06,
        peak_gain: 0.14,
      },
      bubble(0.04, 420),
      bubble(0.13, 520),
      bubble(0.2, 380),
      bubble(0.29, 610),
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 1318.51, end_hz: 1318.51 },
        delay_seconds: 0.36,
        duration_seconds: 0.5,
        attack_seconds: 0.01,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 2217.46, end_hz: 2217.46 },
        delay_seconds: 0.42,
        duration_seconds: 0.45,
        attack_seconds: 0.01,
        peak_gain: 0.06,
      },
    ],
  },

  // Drinking a potion: the cork's soft pop, then three glugs, each a touch
  // lower and quieter as the flask empties.
  drink_potion: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 2200, end_hz: 900 },
        filter_q: 1.6,
        duration_seconds: 0.05,
        attack_seconds: 0.003,
        peak_gain: 0.12,
      },
      glug(0.08, 210, 0.2),
      glug(0.08 + DRINK_GLUG_INTERVAL_SECONDS, 190, 0.17),
      glug(0.08 + 2 * DRINK_GLUG_INTERVAL_SECONDS, 170, 0.14),
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 700, end_hz: 250 },
        filter_q: 0.8,
        delay_seconds: 0.08,
        duration_seconds: 0.36,
        attack_seconds: 0.03,
        peak_gain: 0.05,
      },
    ],
  },
} as const satisfies Record<CraftingSoundEffectId, SoundEffectDefinition>;
