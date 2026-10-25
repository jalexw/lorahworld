// thunder-recipes.ts
//
// Thunder as synth recipes, shaped by how near the strike fell: close by, a
// sharp crack (bright noise, played over white noise) and then a deep boom
// rolling on in staggered waves (played over brown noise); far off, no crack
// — only a low, slow-swelling rumble that rolls on longer. Longer than the
// one-shot effects in the registry (which must stay under a second), so
// they are built here, varied at random every strike. Pure.

import type { SoundEffectDefinition, SoundEffectNoiseLayer } from "../../SoundEffectDefinition";
import { between, countBetween } from "../calls/call-random";

/** Strikes nearer than this (in nearness, see `thunderNearness`) crack before they boom. */
export const THUNDER_CRACK_NEARNESS = 0.45 as const satisfies number;

/** The boom's loudest layer at full loudness; the crack's. */
export const THUNDER_BOOM_GAIN = 0.75 as const satisfies number;
export const THUNDER_CRACK_GAIN = 0.4 as const satisfies number;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

/** How loud a strike's thunder is, in (0, 1]: nearer is louder; `fade` eases a storm in and out. */
export function thunderLoudness(nearness: number, fade: number): number {
  return (0.35 + 0.65 * clamp01(nearness)) * clamp01(fade);
}

/** The crack of a near strike (play over white noise), or null for a far one. */
export function thunderCrackRecipe(
  nearness: number,
  loudness: number,
  random: () => number,
): SoundEffectDefinition | null {
  const near: number = clamp01(nearness);
  if (near < THUNDER_CRACK_NEARNESS) {
    return null;
  }
  const gain: number = Math.max(0.001, THUNDER_CRACK_GAIN * clamp01(loudness) * near);
  return {
    layers: [
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: between(random, 1800, 2600), end_hz: 700 },
        duration_seconds: 0.35,
        attack_seconds: 0.004,
        peak_gain: gain,
      },
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1200, end_hz: 300 },
        filter_q: 0.6,
        delay_seconds: 0.02,
        duration_seconds: 0.6,
        attack_seconds: 0.01,
        peak_gain: gain * 0.65,
      },
    ],
  };
}

/** The boom and its rolls (play over brown noise): longer, lower and slower to swell the farther off. */
export function thunderRumbleRecipe(
  nearness: number,
  loudness: number,
  random: () => number,
): SoundEffectDefinition {
  const near: number = clamp01(nearness);
  const far: number = 1 - near;
  const gain: number = Math.max(0.001, THUNDER_BOOM_GAIN * clamp01(loudness));
  const layers: SoundEffectNoiseLayer[] = [
    {
      kind: "noise",
      filter_type: "lowpass",
      filter_frequency: { start_hz: 380 * (0.55 + 0.45 * near), end_hz: 70 },
      filter_q: 0.8,
      duration_seconds: between(random, 2.2, 3.2) + 1.5 * far,
      attack_seconds: 0.03 + 0.5 * far,
      peak_gain: gain * (0.55 + 0.45 * near),
    },
  ];
  const rolls: number = countBetween(random, 3, 5);
  let at: number = 0.25 + 0.3 * far;
  for (let i = 0; i < rolls; i++) {
    layers.push({
      kind: "noise",
      filter_type: "lowpass",
      filter_frequency: { start_hz: between(random, 220, 300) * (0.7 + 0.3 * near), end_hz: 60 },
      filter_q: 0.9,
      delay_seconds: at,
      duration_seconds: between(random, 1.4, 2.6),
      attack_seconds: between(random, 0.15, 0.4),
      peak_gain: gain * 0.6 * 0.85 ** i * between(random, 0.6, 1),
    });
    at += between(random, 0.4, 0.9);
  }
  return { layers };
}
