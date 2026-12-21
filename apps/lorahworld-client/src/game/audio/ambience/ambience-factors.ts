// ambience-factors.ts
//
// The curves and tables the ambience mixer (`ambience-mix.ts`) shapes its
// layers by: how exposed a peak is, when the birds sing and the crickets
// chirp, which ground each lives over and which weather they keep singing
// in, and the slow swell of the surf. Tables, so another ground or weather
// is one more entry. Pure.

import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { TerrainType } from "@lorahworld/common/Terrain";

export function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t: number = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** The heaviest precipitation a weather brings (the thunderstorm's). */
export const STORM_PRECIPITATION = 1.6 as const satisfies number;

/** Ground heights over which the camera goes from sheltered lowland to an exposed peak. */
export const PEAK_START_HEIGHT = 7 as const satisfies number;
export const PEAK_FULL_HEIGHT = 16 as const satisfies number;

/** How exposed the ground under the camera is, in [0, 1]: 0 in the lowlands, 1 on a peak. */
export function peakExposure(ground_height: number): number {
  return smoothstep(PEAK_START_HEIGHT, PEAK_FULL_HEIGHT, ground_height);
}

/** How much birdsong each ground holds, in [0, 1] (none over ground not listed). */
export const BIRD_HABITAT: Readonly<Partial<Record<TerrainType, number>>> = {
  GRASS: 1,
  AUTUMN_GRASS: 0.9,
  DRY_GRASS: 0.55,
  DIRT: 0.45,
  STONE: 0.2,
  GRAVEL: 0.2,
  COBBLESTONE: 0.35, // the sparrows of a town square
  SAND: 0.15,
  SNOW: 0.05,
};

/** How many crickets each ground holds, in [0, 1] — none on snow, ice or bare rock. */
export const CRICKET_HABITAT: Readonly<Partial<Record<TerrainType, number>>> = {
  GRASS: 1,
  DRY_GRASS: 1,
  AUTUMN_GRASS: 0.7,
  DIRT: 0.4,
  SAND: 0.2,
};

/** How much of the birdsong each weather leaves (the rain's precipitation hushes it further). */
export const BIRD_WEATHER: Readonly<Record<WeatherCondition, number>> = {
  clear: 1,
  partly_cloudy: 0.9,
  cloudy: 0.65,
  fog: 0.4,
  rain: 0.15,
  storm: 0,
};

/** How many crickets keep chirping in each weather. */
export const CRICKET_WEATHER: Readonly<Record<WeatherCondition, number>> = {
  clear: 1,
  partly_cloudy: 1,
  cloudy: 0.9,
  fog: 0.75,
  rain: 0.1,
  storm: 0,
};

/** The time-of-day phase the dawn chorus peaks at (0 is sunrise). */
export const DAWN_CHORUS_PHASE = 0.04 as const satisfies number;
/** Noon, when the heat brings a lull. */
export const NOON_LULL_PHASE = 0.25 as const satisfies number;

/** How far apart two time-of-day phases are, the short way round the day. */
function phaseDistance(a: number, b: number): number {
  const d: number = (((a - b) % 1) + 1.5) % 1;
  return Math.abs(d - 0.5);
}

/**
 * How much the birds sing at a daylight factor and phase, in [0, 1]: silent
 * at night, a full dawn chorus just after sunrise, a lull in the noon heat
 * and a quieter evening song.
 */
export function birdsongByTimeOfDay(daylight: number, phase: number): number {
  const day: number = smoothstep(0.12, 0.5, daylight);
  const chorus: number = Math.exp(-((phaseDistance(phase, DAWN_CHORUS_PHASE) / 0.05) ** 2));
  const lull: number = Math.exp(-((phaseDistance(phase, NOON_LULL_PHASE) / 0.06) ** 2));
  return clamp01(day * (0.7 + 0.4 * chorus - 0.3 * lull));
}

/** How much the crickets chirp at a daylight factor, in [0, 1]: from dusk until dawn. */
export function cricketsByTimeOfDay(daylight: number): number {
  return 1 - smoothstep(0.05, 0.35, daylight);
}

/**
 * The surf's swell at a time (seconds), in [0, 1]: two slow, incommensurate
 * wave trains, so the breakers come in irregular sets rather than a metronome.
 */
export function surfSwell(time: number): number {
  const t: number = Number.isFinite(time) ? time : 0;
  const a: number = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 7.3);
  const b: number = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 11.9 + 1.3);
  return clamp01(0.65 * a * a + 0.35 * b * b);
}

/**
 * A fountain's burble in [0, 1]: three quick, incommensurate wobbles, so
 * its babble rises and falls in level and pitch like water playing, never
 * in a steady beat.
 */
export function fountainBurble(time: number): number {
  const t: number = Number.isFinite(time) ? time : 0;
  const wobble: number =
    0.5 * Math.sin(t * 7.3) + 0.3 * Math.sin(t * 11.9 + 1.3) + 0.2 * Math.sin(t * 3.1 + 0.4);
  return clamp01(0.5 + 0.5 * wobble);
}
