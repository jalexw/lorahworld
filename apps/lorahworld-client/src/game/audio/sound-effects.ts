import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** Every sound effect the game can play, named by what happened. */
export type SoundEffectId = "melee_attack" | "cast_spell" | "take_damage";

/**
 * The synth recipe for each sound effect. Frequencies sweep exponentially
 * from `start_hz` to `end_hz` over the layer's duration, so a falling sweep
 * reads as a swing or an impact and a rising one as a wind-up or a release.
 */
export const SOUND_EFFECTS: Record<SoundEffectId, SoundEffectDefinition> = {
  // A stick swung through the air: a downward band-passed noise whoosh with
  // a short low tone giving the swing some body.
  melee_attack: {
    layers: [
      {
        kind: "noise",
        filter_type: "bandpass",
        filter_frequency: { start_hz: 1400, end_hz: 350 },
        filter_q: 1.2,
        duration_seconds: 0.2,
        attack_seconds: 0.03,
        peak_gain: 0.5,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 220, end_hz: 90 },
        duration_seconds: 0.14,
        attack_seconds: 0.02,
        peak_gain: 0.18,
      },
    ],
  },

  // A fireball leaving the staff: a rising triangle sweep with a delayed
  // shimmer an octave up, over an airy high-passed "fwoosh" tail.
  cast_spell: {
    layers: [
      {
        kind: "tone",
        waveform: "triangle",
        frequency: { start_hz: 260, end_hz: 1100 },
        duration_seconds: 0.3,
        attack_seconds: 0.02,
        peak_gain: 0.28,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 520, end_hz: 2200 },
        delay_seconds: 0.04,
        duration_seconds: 0.3,
        attack_seconds: 0.05,
        peak_gain: 0.12,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 900, end_hz: 2600 },
        duration_seconds: 0.4,
        attack_seconds: 0.08,
        peak_gain: 0.2,
      },
    ],
  },

  // Taking a hit: a punchy sawtooth drop with a short low noise crack, so a
  // hit registers even with the damage vignette off-screen-edge and subtle.
  take_damage: {
    layers: [
      {
        kind: "tone",
        waveform: "sawtooth",
        frequency: { start_hz: 200, end_hz: 55 },
        duration_seconds: 0.25,
        attack_seconds: 0.005,
        peak_gain: 0.35,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 900, end_hz: 250 },
        filter_q: 0.8,
        duration_seconds: 0.12,
        attack_seconds: 0.005,
        peak_gain: 0.4,
      },
    ],
  },
};

export function getSoundEffectDefinition(
  sound_effect_id: SoundEffectId,
): SoundEffectDefinition {
  return SOUND_EFFECTS[sound_effect_id];
}

export default SOUND_EFFECTS;
