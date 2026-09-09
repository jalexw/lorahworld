// noise-tuning.ts
//
// The octaves every noise field of a biome generator is read from, bundled
// so the same biome code can roll worlds at different scales: biome_v1 is
// the world's original tuning (constants.ts) and biome_v2 is the same
// tuning with every period multiplied by BIOME_V2_NOISE_SCALE, so oceans,
// mountain ranges and climate regions all span that many times the
// distance — larger, calmer biomes instead of a new one every couple of
// chunks. Existing worlds keep the generator (and so the scale) stored on
// their row; changing a tuning in place would move the persisted heights of
// an existing world's unexplored chunks, so a new scale is a new generator.

import type { INoiseOctave } from "../noise";
import {
  ELEVATION_NOISE_OCTAVES,
  MOISTURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
} from "./constants";

export interface IBiomeNoiseTuning {
  /** Quantized into height levels: oceans, lowlands, mountains. */
  readonly elevation: readonly INoiseOctave[];
  /** Dry / moderate / wet. */
  readonly moisture: readonly INoiseOctave[];
  /** Cold / temperate / hot (before the altitude lapse). */
  readonly temperature: readonly INoiseOctave[];
  /** Serene / ordinary / spooky. */
  readonly spookiness: readonly INoiseOctave[];
}

/** The same octaves with every period multiplied by `scale` (amplitudes kept). */
export function scaleNoiseOctaves(
  octaves: readonly INoiseOctave[],
  scale: number,
): INoiseOctave[] {
  return octaves.map(
    ({ period, amplitude }): INoiseOctave => ({
      period: period * scale,
      amplitude,
    }),
  );
}

/** Every field of `tuning` stretched by `scale` (see {@link scaleNoiseOctaves}). */
export function scaleBiomeNoiseTuning(
  tuning: IBiomeNoiseTuning,
  scale: number,
): IBiomeNoiseTuning {
  return {
    elevation: scaleNoiseOctaves(tuning.elevation, scale),
    moisture: scaleNoiseOctaves(tuning.moisture, scale),
    temperature: scaleNoiseOctaves(tuning.temperature, scale),
    spookiness: scaleNoiseOctaves(tuning.spookiness, scale),
  };
}

/** biome_v1: the world's original noise scale (periods in chunks). */
export const BIOME_V1_NOISE_TUNING: IBiomeNoiseTuning = {
  elevation: ELEVATION_NOISE_OCTAVES,
  moisture: MOISTURE_NOISE_OCTAVES,
  temperature: TEMPERATURE_NOISE_OCTAVES,
  spookiness: SPOOKINESS_NOISE_OCTAVES,
};

/**
 * How many times wider biome_v2's noise features are than biome_v1's. At 1
 * the median biome region was two chunks and two chunks in five bordered a
 * different biome; at 3 the median land region is 15-25 chunks and about
 * one chunk in six sits on a biome border, while every biome still turns up
 * within a hundred chunks of the spawn.
 */
export const BIOME_V2_NOISE_SCALE = 3 as const satisfies number;

/** biome_v2: biome_v1 stretched BIOME_V2_NOISE_SCALE times. */
export const BIOME_V2_NOISE_TUNING: IBiomeNoiseTuning = scaleBiomeNoiseTuning(
  BIOME_V1_NOISE_TUNING,
  BIOME_V2_NOISE_SCALE,
);
