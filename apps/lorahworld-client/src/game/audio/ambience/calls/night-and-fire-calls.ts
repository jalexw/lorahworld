// night-and-fire-calls.ts
//
// The other occasional calls as synth recipes, a fresh one each time:
// a cricket's chirp (a few very short, high pulses), a campfire's crackle
// (sharp pops of bright noise, now and then a resinous snap) and a cave's
// drip (a quick upward "plip" of a drop meeting a pool, which the bed's
// echo carries off the walls). Pure.

import type { SoundEffectDefinition, SoundEffectLayer } from "../../SoundEffectDefinition";
import { between, countBetween } from "./call-random";

/** Each call's loudest layer at full loudness. */
export const CRICKET_CHIRP_GAIN = 0.03 as const satisfies number;
export const CRACKLE_GAIN = 0.22 as const satisfies number;
export const DRIP_GAIN = 0.07 as const satisfies number;

function loud(loudness: number): number {
  return Math.min(1, Math.max(0.001, loudness));
}

/** A cricket's chirp: three or four pulses of one high note, 30 ms apart. */
export function cricketChirpRecipe(random: () => number, loudness: number): SoundEffectDefinition {
  const hz: number = between(random, 4300, 5000);
  const gain: number = CRICKET_CHIRP_GAIN * loud(loudness) * between(random, 0.5, 1);
  const pulses: number = countBetween(random, 3, 4);
  const layers: SoundEffectLayer[] = [];
  for (let i = 0; i < pulses; i++) {
    layers.push({
      kind: "tone",
      waveform: "sine",
      frequency: { start_hz: hz, end_hz: hz * 0.98 },
      delay_seconds: i * 0.03,
      duration_seconds: 0.016,
      attack_seconds: 0.003,
      peak_gain: gain,
    });
  }
  return { layers };
}

/** A campfire's crackle: one to three pops, and a snap now and then. */
export function campfireCrackleRecipe(random: () => number, loudness: number): SoundEffectDefinition {
  const gain: number = CRACKLE_GAIN * loud(loudness);
  const pops: number = countBetween(random, 1, 3);
  const layers: SoundEffectLayer[] = [];
  let at = 0;
  for (let i = 0; i < pops; i++) {
    const hz: number = between(random, 2500, 5000);
    layers.push({
      kind: "noise",
      filter_type: "highpass",
      filter_frequency: { start_hz: hz, end_hz: hz * 0.6 },
      delay_seconds: at,
      duration_seconds: between(random, 0.008, 0.025),
      attack_seconds: 0.001,
      peak_gain: gain * between(random, 0.5, 1),
    });
    at += between(random, 0.015, 0.04);
  }
  if (random() < 0.2) {
    const hz: number = between(random, 900, 1600);
    layers.push({
      kind: "noise",
      filter_type: "bandpass",
      filter_frequency: { start_hz: hz, end_hz: 600 },
      filter_q: 3,
      delay_seconds: at,
      duration_seconds: 0.04,
      attack_seconds: 0.002,
      peak_gain: gain * 0.5,
    });
  }
  return { layers };
}

/** A drop falling into a cave pool: a quick rising plip with a faint ring above it. */
export function caveDripRecipe(random: () => number, loudness: number): SoundEffectDefinition {
  const hz: number = between(random, 700, 1300);
  const rise: number = between(random, 1.9, 2.5);
  const duration: number = between(random, 0.04, 0.06);
  const gain: number = DRIP_GAIN * loud(loudness) * between(random, 0.5, 1);
  return {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: hz, end_hz: hz * rise },
        duration_seconds: duration,
        attack_seconds: 0.002,
        peak_gain: gain,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: hz * rise * 1.35, end_hz: hz * rise * 1.3 },
        delay_seconds: duration * 0.6,
        duration_seconds: 0.03,
        attack_seconds: 0.002,
        peak_gain: gain * 0.3,
      },
    ],
  };
}
