import type { SoundEffectDefinition } from "./SoundEffectDefinition";

/** Every sound effect the game can play, named by what happened. */
export type SoundEffectId =
  | "melee_attack"
  | "cast_spell"
  | "take_damage"
  | "equip_swap"
  | "eat_food"
  | "mine_block"
  | "healed";

/**
 * The synth recipe for each sound effect. Frequencies sweep exponentially
 * from `start_hz` to `end_hz` over the layer's duration, so a falling sweep
 * reads as a swing or an impact and a rising one as a wind-up or a release.
 */
/** Time between the two bites of the eating sound. */
const EAT_FOOD_SECOND_BITE_DELAY_SECONDS = 0.16;

export const SOUND_EFFECTS: Record<SoundEffectId, SoundEffectDefinition> = {
  // A hand or tool knocking on a block, once per mining swing: a short,
  // dull low-passed thump with a low tone underneath — a knock, not a whoosh,
  // since it repeats every swing for as long as the button is held.
  mine_block: {
    layers: [
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 900, end_hz: 200 },
        filter_q: 0.9,
        duration_seconds: 0.08,
        attack_seconds: 0.004,
        peak_gain: 0.28,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 150, end_hz: 70 },
        duration_seconds: 0.09,
        attack_seconds: 0.004,
        peak_gain: 0.14,
      },
    ],
  },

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

  // Swapping the held item, played at the handoff where the stowed item is
  // gone and the new one starts out of the pocket: a soft cloth swish — a
  // rising high-passed noise rustle — over a quiet muffled "pat" as the new
  // item settles into the hand. Deliberately quieter than the combat sounds:
  // flicking through the hotbar plays it on every handoff.
  equip_swap: {
    layers: [
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 700, end_hz: 2800 },
        filter_q: 0.7,
        duration_seconds: 0.16,
        attack_seconds: 0.02,
        peak_gain: 0.22,
      },
      {
        kind: "noise",
        filter_type: "lowpass",
        filter_frequency: { start_hz: 600, end_hz: 200 },
        filter_q: 0.8,
        delay_seconds: 0.05,
        duration_seconds: 0.1,
        attack_seconds: 0.01,
        peak_gain: 0.14,
      },
    ],
  },

  // Healing landing on you: two soft sine chimes rising a fifth apart, the
  // second a little late, over a faint airy shimmer — warm and rounded, the
  // opposite of the take_damage crack.
  healed: {
    layers: [
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 440, end_hz: 660 },
        duration_seconds: 0.32,
        attack_seconds: 0.03,
        peak_gain: 0.24,
      },
      {
        kind: "tone",
        waveform: "sine",
        frequency: { start_hz: 660, end_hz: 990 },
        delay_seconds: 0.1,
        duration_seconds: 0.36,
        attack_seconds: 0.03,
        peak_gain: 0.18,
      },
      {
        kind: "noise",
        filter_type: "highpass",
        filter_frequency: { start_hz: 2400, end_hz: 5200 },
        filter_q: 0.8,
        delay_seconds: 0.05,
        duration_seconds: 0.4,
        attack_seconds: 0.1,
        peak_gain: 0.06,
      },
    ],
  },

  eat_food: {
  // Eating berries: two quick, soft crunches — short low-passed noise bursts
  // with a falling filter, the second a touch quieter — each with a muted
  // low tone underneath so the bite has some body. Deliberately gentle: a
  // snack, not a hit.
  layers: [
    {
      kind: "noise",
      filter_type: "lowpass",
      filter_frequency: { start_hz: 2200, end_hz: 500 },
      filter_q: 1.1,
      duration_seconds: 0.09,
      attack_seconds: 0.005,
      peak_gain: 0.3,
    },
    {
      kind: "tone",
      waveform: "triangle",
      frequency: { start_hz: 180, end_hz: 110 },
      duration_seconds: 0.08,
      attack_seconds: 0.005,
      peak_gain: 0.1,
    },
    {
      kind: "noise",
      filter_type: "lowpass",
      filter_frequency: { start_hz: 1900, end_hz: 450 },
      filter_q: 1.1,
      delay_seconds: EAT_FOOD_SECOND_BITE_DELAY_SECONDS,
      duration_seconds: 0.09,
      attack_seconds: 0.005,
      peak_gain: 0.24,
    },
    {
      kind: "tone",
      waveform: "triangle",
      frequency: { start_hz: 160, end_hz: 100 },
      delay_seconds: EAT_FOOD_SECOND_BITE_DELAY_SECONDS,
      duration_seconds: 0.08,
      attack_seconds: 0.005,
      peak_gain: 0.08,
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
