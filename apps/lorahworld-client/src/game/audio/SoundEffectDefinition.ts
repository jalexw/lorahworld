/**
 * Sound effects are synthesized in the browser rather than loaded from audio
 * files: each effect is a hand-authored recipe of tone and noise layers,
 * interpreted into a Web Audio node graph by `scheduleSoundEffect`. Keeping
 * the recipes as plain data (like the hand-authored animation clip configs)
 * makes them reviewable, testable, and tunable without touching any assets.
 */

/** An exponential glide from one frequency to another over a layer's life. */
export interface SoundEffectFrequencySweep {
  /**
   * Hz when the layer starts. Must be positive — Web Audio exponential ramps
   * cannot pass through zero.
   */
  start_hz: number;
  /** Hz when the layer ends. Must be positive. */
  end_hz: number;
}

interface SoundEffectLayerBase {
  /** Seconds after the effect starts before this layer begins sounding. */
  delay_seconds?: number;
  /** How long this layer sounds for, from its own (possibly delayed) start. */
  duration_seconds: number;
  /**
   * Linear gain the layer ramps up to, 0..1 (applied under the player's
   * master volume). Layers of one effect sum, so keep the total near 1.
   */
  peak_gain: number;
  /**
   * Seconds of linear fade-in from silence to `peak_gain`; the remainder of
   * the duration decays exponentially back to silence. Must not exceed
   * `duration_seconds`.
   */
  attack_seconds: number;
}

/** A single oscillator sweeping between two frequencies. */
export interface SoundEffectToneLayer extends SoundEffectLayerBase {
  kind: "tone";
  waveform: "sine" | "square" | "sawtooth" | "triangle";
  frequency: SoundEffectFrequencySweep;
}

/** White noise played through a swept biquad filter. */
export interface SoundEffectNoiseLayer extends SoundEffectLayerBase {
  kind: "noise";
  filter_type: "lowpass" | "highpass" | "bandpass";
  filter_frequency: SoundEffectFrequencySweep;
  /** Filter resonance (biquad Q). Defaults to the Web Audio default of 1. */
  filter_q?: number;
}

export type SoundEffectLayer = SoundEffectToneLayer | SoundEffectNoiseLayer;

export interface SoundEffectDefinition {
  /** The layers that sound together to make the effect. */
  layers: readonly SoundEffectLayer[];
}

/**
 * How long the whole effect sounds for: the end of the latest-ending layer,
 * measured from the effect's start.
 */
export function soundEffectDurationSeconds(
  definition: SoundEffectDefinition,
): number {
  let duration: number = 0;
  for (const layer of definition.layers) {
    duration = Math.max(
      duration,
      (layer.delay_seconds ?? 0) + layer.duration_seconds,
    );
  }
  return duration;
}
