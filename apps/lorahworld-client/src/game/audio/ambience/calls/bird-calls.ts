// bird-calls.ts
//
// Birdsong as synth recipes, a fresh one every call: quick rising chirps, a
// fast trill between two notes, or a two-note whistle falling away ("fee-
// bee"), each pitched and timed at random so a meadow never repeats itself.
// All sine sweeps — bird calls are nearly pure tones — and soft: a call is
// a voice in the distance, not a sound effect. Pure.

import type { SoundEffectDefinition, SoundEffectToneLayer } from "../../SoundEffectDefinition";
import { between, countBetween, pickOne } from "./call-random";

export type BirdCallStyle = "chirps" | "trill" | "whistle";

export const BIRD_CALL_STYLES = ["chirps", "trill", "whistle"] as const satisfies readonly BirdCallStyle[];

/** A bird call's loudest layer at full loudness. */
export const BIRD_CALL_GAIN = 0.07 as const satisfies number;

function tone(
  start_hz: number,
  end_hz: number,
  delay_seconds: number,
  duration_seconds: number,
  attack_seconds: number,
  peak_gain: number,
): SoundEffectToneLayer {
  return {
    kind: "tone",
    waveform: "sine",
    frequency: { start_hz, end_hz },
    delay_seconds,
    duration_seconds,
    attack_seconds,
    peak_gain,
  };
}

function chirps(random: () => number, gain: number): SoundEffectToneLayer[] {
  const base: number = between(random, 2600, 3800);
  const count: number = countBetween(random, 2, 4);
  const spacing: number = between(random, 0.09, 0.13);
  const layers: SoundEffectToneLayer[] = [];
  for (let i = 0; i < count; i++) {
    const start: number = base * between(random, 0.9, 1);
    layers.push(tone(start, start * between(random, 1.25, 1.5), i * spacing, between(random, 0.05, 0.08), 0.008, gain * between(random, 0.8, 1)));
  }
  return layers;
}

function trill(random: () => number, gain: number): SoundEffectToneLayer[] {
  const high: number = between(random, 3000, 4200);
  const low: number = high * between(random, 0.78, 0.86);
  const count: number = countBetween(random, 6, 10);
  const layers: SoundEffectToneLayer[] = [];
  for (let i = 0; i < count; i++) {
    const hz: number = i % 2 === 0 ? high : low;
    layers.push(tone(hz, hz * 0.94, i * 0.045, 0.035, 0.006, gain * 0.7));
  }
  return layers;
}

function whistle(random: () => number, gain: number): SoundEffectToneLayer[] {
  const first: number = between(random, 2200, 2800);
  const second: number = first * between(random, 0.76, 0.84);
  return [
    tone(first, first * 1.08, 0, 0.22, 0.04, gain * 0.75),
    tone(second, second * 0.94, between(random, 0.26, 0.32), 0.25, 0.04, gain * 0.7),
  ];
}

const STYLES: Readonly<Record<BirdCallStyle, (random: () => number, gain: number) => SoundEffectToneLayer[]>> = {
  chirps,
  trill,
  whistle,
};

/**
 * A bird call at a loudness in (0, 1] (how busy the birdsong is, and how
 * near this bird happens to be), in a style picked at random unless given.
 */
export function birdCallRecipe(
  random: () => number,
  loudness: number,
  style: BirdCallStyle = pickOne(random, BIRD_CALL_STYLES),
): SoundEffectDefinition {
  // Some birds sing from far off
  const gain: number = BIRD_CALL_GAIN * Math.min(1, Math.max(0, loudness)) * between(random, 0.4, 1);
  return { layers: STYLES[style](random, Math.max(gain, 0.001)) };
}
