// shepherd-sound-effects.ts
//
// The shepherd's sounds — shearing a sheep (see
// @lorahworld/common/Combat/mob-fleece), laying a dye on a garment (see
// @lorahworld/common/Dyes) and making a bed your spawn point — as synth
// recipes like the rest, spread into the registry in sound-effects.ts.

import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** The shepherd's sound effects' ids (members of `SoundEffectId`). */
export type ShepherdSoundEffectId = "shear_wool" | "dye_cloth" | "spawn_point_set";

/** Seconds between the snips of a shearing. */
const SNIP_INTERVAL_SECONDS = 0.12;

/** One snip of the shears: a bright, short metallic shhk with a click under it. */
function snip(delay_seconds: number) {
  return [
    {
      kind: "noise",
      filter_type: "highpass",
      filter_frequency: { start_hz: 5200, end_hz: 3200 },
      filter_q: 1.4,
      delay_seconds,
      duration_seconds: 0.05,
      attack_seconds: 0.002,
      peak_gain: 0.18,
    },
    {
      kind: "tone",
      waveform: "triangle",
      frequency: { start_hz: 1900, end_hz: 1300 },
      delay_seconds,
      duration_seconds: 0.03,
      attack_seconds: 0.002,
      peak_gain: 0.06,
    },
  ] as const;
}

export const SHEPHERD_SOUND_EFFECTS = {
  // Shearing: three quick snips, then the soft fwump of the fleece coming
  // away — a low, breathy, low-passed puff.
  shear_wool: {
    layers: [
      ...snip(0),
      ...snip(SNIP_INTERVAL_SECONDS),
      ...snip(SNIP_INTERVAL_SECONDS * 2),
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 900, end_hz: 220 },
        filter_q: 0.8,
        delay_seconds: SNIP_INTERVAL_SECONDS * 3,
        duration_seconds: 0.22,
        attack_seconds: 0.03,
        peak_gain: 0.16,
      },
    ],
  },
  // Dyeing: a soft swish of cloth through a dye bath and a little rising
  // bubble of colour taking.
  dye_cloth: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 700, end_hz: 1800 },
        filter_q: 0.9,
        duration_seconds: 0.26,
        attack_seconds: 0.06,
        peak_gain: 0.2,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 420, end_hz: 980 },
        delay_seconds: 0.12,
        duration_seconds: 0.12,
        attack_seconds: 0.01,
        peak_gain: 0.1,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 640, end_hz: 1400 },
        delay_seconds: 0.2,
        duration_seconds: 0.1,
        attack_seconds: 0.008,
        peak_gain: 0.08,
      },
    ],
  },
  // A bed made your spawn point: a soft, sleepy two-note lullaby chime —
  // a falling fifth on warm sine bells over a hushed pad.
  spawn_point_set: {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 784, end_hz: 784 },
        duration_seconds: 0.5,
        attack_seconds: 0.01,
        peak_gain: 0.15,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 523, end_hz: 523 },
        delay_seconds: 0.22,
        duration_seconds: 0.7,
        attack_seconds: 0.01,
        peak_gain: 0.15,
      },
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 262, end_hz: 262 },
        duration_seconds: 0.9,
        attack_seconds: 0.2,
        peak_gain: 0.07,
      },
    ],
  },
} as const satisfies Record<ShepherdSoundEffectId, SoundEffectDefinition>;
