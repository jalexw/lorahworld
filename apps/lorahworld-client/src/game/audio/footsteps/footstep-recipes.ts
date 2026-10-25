// footstep-recipes.ts
//
// A footstep as a synth recipe, built fresh every step from its surface's
// sound (`footstep-surfaces.ts`) with a little random give in pitch and
// level — no two steps alike, so walking never sounds like a loop — and
// the thud of landing from a jump or a fall: a low knock and a dull burst,
// heavier the harder the fall, over the surface's own step. Both sit well
// under the combat sounds (a step is quieter than wading's slosh). Pure.

import type { SoundEffectDefinition, SoundEffectLayer } from "../SoundEffectDefinition";
import { between, countBetween } from "../ambience/calls/call-random";
import { FOOTSTEP_SURFACE_SOUNDS, type FootstepSurface } from "./footstep-surfaces";

/** How far a step's pitches wander from the surface's, as a share either way. */
export const FOOTSTEP_PITCH_JITTER = 0.08 as const satisfies number;

/** The landing thud's gains: at the softest landing, and added at the hardest. */
export const LANDING_THUD_BASE_GAIN = 0.06 as const satisfies number;
export const LANDING_THUD_IMPACT_GAIN = 0.12 as const satisfies number;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function jitter(random: () => number): number {
  return between(random, 1 - FOOTSTEP_PITCH_JITTER, 1 + FOOTSTEP_PITCH_JITTER);
}

function stepLayers(surface: FootstepSurface, loudness: number, random: () => number): SoundEffectLayer[] {
  const sound = FOOTSTEP_SURFACE_SOUNDS[surface];
  const level: number = Math.max(0.001, clamp01(loudness));
  const pitch: number = jitter(random);
  const { body, grains, heel } = sound;
  const layers: SoundEffectLayer[] = [
    {
      kind: "noise",
      filter_type: body.filter_type,
      filter_frequency: { start_hz: body.start_hz * pitch, end_hz: body.end_hz * pitch },
      filter_q: body.q,
      duration_seconds: body.duration_seconds,
      attack_seconds: body.attack_seconds,
      peak_gain: body.gain * level * between(random, 0.85, 1),
    },
  ];
  if (heel) {
    layers.push({
      kind: "tone",
      waveform: heel.waveform,
      frequency: { start_hz: heel.start_hz * pitch, end_hz: heel.end_hz * pitch },
      duration_seconds: heel.duration_seconds,
      attack_seconds: 0.003,
      peak_gain: heel.gain * level,
    });
  }
  if (grains) {
    const count: number = countBetween(random, grains.count[0], grains.count[1]);
    let at: number = body.attack_seconds;
    for (let i = 0; i < count; i++) {
      const hz: number = between(random, grains.hz[0], grains.hz[1]);
      layers.push({
        kind: "noise",
        filter_type: grains.filter_type,
        filter_frequency: { start_hz: hz, end_hz: hz * 0.8 },
        filter_q: grains.q,
        delay_seconds: at,
        duration_seconds: grains.duration_seconds,
        attack_seconds: 0.002,
        peak_gain: grains.gain * level * between(random, 0.6, 1),
      });
      at += between(random, grains.spacing[0], grains.spacing[1]);
    }
  }
  return layers;
}

/** One footstep on a surface at a loudness in (0, 1] (a sprint's step is loudest). */
export function footstepRecipe(
  surface: FootstepSurface,
  loudness: number,
  random: () => number = Math.random,
): SoundEffectDefinition {
  return { layers: stepLayers(surface, loudness, random) };
}

/** Landing on a surface from a jump or a fall, `impact` in [0, 1] from soft to hard. */
export function landingRecipe(
  surface: FootstepSurface,
  impact: number,
  random: () => number = Math.random,
): SoundEffectDefinition {
  const hard: number = clamp01(impact);
  const thud: number = LANDING_THUD_BASE_GAIN + LANDING_THUD_IMPACT_GAIN * hard;
  return {
    layers: [
      ...stepLayers(surface, 1, random),
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 600, end_hz: 150 },
        filter_q: 0.8,
        duration_seconds: 0.12,
        attack_seconds: 0.004,
        peak_gain: thud * 0.85,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 95, end_hz: 45 },
        duration_seconds: 0.16 + 0.06 * hard,
        attack_seconds: 0.005,
        peak_gain: thud,
      },
    ],
  };
}
