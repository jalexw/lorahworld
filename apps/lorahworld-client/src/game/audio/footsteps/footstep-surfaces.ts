// footstep-surfaces.ts
//
// What a footstep sounds like on each kind of ground, as data: the scuff of
// the sole (one band of noise), the crunching grains after it on snow,
// gravel and dry leaves, and the heel's knock (a short low tone — hollow on
// wood, hard on stone, glassy on ice). Which surface the ground is: every
// terrain type and block material maps to one. A new surface is one entry
// here; `footstep-recipes.ts` builds a varied step from it. Pure data.

import type { BlockMaterial } from "@lorahworld/common/Blocks";
import type { TerrainType } from "@lorahworld/common/Terrain";

export type FootstepSurface =
  | "grass"
  | "leaves"
  | "dirt"
  | "sand"
  | "snow"
  | "gravel"
  | "stone"
  | "wood"
  | "ice"
  | "water";

type FilterType = "lowpass" | "highpass" | "bandpass";

export interface IFootstepSurfaceSound {
  /** The sole's scuff: a band of noise sweeping from `start_hz` to `end_hz`. */
  body: {
    filter_type: FilterType;
    start_hz: number;
    end_hz: number;
    q: number;
    duration_seconds: number;
    attack_seconds: number;
    gain: number;
  };
  /** Crunching grains after the scuff, `count` of them `spacing` seconds apart. */
  grains?: {
    count: readonly [number, number];
    spacing: readonly [number, number];
    filter_type: FilterType;
    hz: readonly [number, number];
    q: number;
    duration_seconds: number;
    gain: number;
  };
  /** The heel's knock. */
  heel?: {
    waveform: "sine" | "triangle";
    start_hz: number;
    end_hz: number;
    duration_seconds: number;
    gain: number;
  };
}

export const FOOTSTEP_SURFACE_SOUNDS: Readonly<Record<FootstepSurface, IFootstepSurfaceSound>> = {
  grass: {
    body: { filter_type: "bandpass", start_hz: 1800, end_hz: 900, q: 0.8, duration_seconds: 0.09, attack_seconds: 0.012, gain: 0.075 },
    grains: { count: [1, 2], spacing: [0.02, 0.04], filter_type: "highpass", hz: [3000, 4500], q: 0.7, duration_seconds: 0.03, gain: 0.02 },
    heel: { waveform: "sine", start_hz: 110, end_hz: 70, duration_seconds: 0.06, gain: 0.025 },
  },
  leaves: {
    body: { filter_type: "highpass", start_hz: 2200, end_hz: 1400, q: 0.7, duration_seconds: 0.1, attack_seconds: 0.01, gain: 0.05 },
    grains: { count: [2, 4], spacing: [0.012, 0.03], filter_type: "bandpass", hz: [2500, 5000], q: 1.5, duration_seconds: 0.02, gain: 0.02 },
    heel: { waveform: "sine", start_hz: 110, end_hz: 70, duration_seconds: 0.05, gain: 0.01 },
  },
  dirt: {
    body: { filter_type: "lowpass", start_hz: 900, end_hz: 250, q: 0.9, duration_seconds: 0.08, attack_seconds: 0.006, gain: 0.09 },
    heel: { waveform: "sine", start_hz: 120, end_hz: 65, duration_seconds: 0.07, gain: 0.04 },
  },
  sand: {
    body: { filter_type: "bandpass", start_hz: 1300, end_hz: 600, q: 0.6, duration_seconds: 0.14, attack_seconds: 0.025, gain: 0.09 },
    heel: { waveform: "sine", start_hz: 90, end_hz: 60, duration_seconds: 0.05, gain: 0.02 },
  },
  snow: {
    body: { filter_type: "lowpass", start_hz: 1600, end_hz: 500, q: 1, duration_seconds: 0.1, attack_seconds: 0.015, gain: 0.05 },
    grains: { count: [3, 5], spacing: [0.012, 0.025], filter_type: "bandpass", hz: [1800, 3200], q: 2, duration_seconds: 0.025, gain: 0.016 },
    heel: { waveform: "sine", start_hz: 100, end_hz: 60, duration_seconds: 0.05, gain: 0.01 },
  },
  gravel: {
    body: { filter_type: "bandpass", start_hz: 2400, end_hz: 1200, q: 0.8, duration_seconds: 0.07, attack_seconds: 0.004, gain: 0.05 },
    grains: { count: [3, 6], spacing: [0.008, 0.02], filter_type: "highpass", hz: [2500, 5000], q: 1, duration_seconds: 0.015, gain: 0.012 },
    heel: { waveform: "sine", start_hz: 140, end_hz: 80, duration_seconds: 0.05, gain: 0.015 },
  },
  stone: {
    body: { filter_type: "bandpass", start_hz: 1500, end_hz: 700, q: 2, duration_seconds: 0.05, attack_seconds: 0.002, gain: 0.07 },
    heel: { waveform: "triangle", start_hz: 260, end_hz: 180, duration_seconds: 0.04, gain: 0.05 },
  },
  wood: {
    body: { filter_type: "bandpass", start_hz: 900, end_hz: 450, q: 3, duration_seconds: 0.07, attack_seconds: 0.003, gain: 0.06 },
    heel: { waveform: "triangle", start_hz: 210, end_hz: 150, duration_seconds: 0.08, gain: 0.07 },
  },
  ice: {
    body: { filter_type: "bandpass", start_hz: 2600, end_hz: 1500, q: 2.5, duration_seconds: 0.04, attack_seconds: 0.002, gain: 0.06 },
    heel: { waveform: "sine", start_hz: 1900, end_hz: 1750, duration_seconds: 0.05, gain: 0.02 },
  },
  // Walking on the water's surface (water walking): a light slap
  water: {
    body: { filter_type: "lowpass", start_hz: 1500, end_hz: 500, q: 1.2, duration_seconds: 0.12, attack_seconds: 0.015, gain: 0.09 },
    grains: { count: [1, 2], spacing: [0.03, 0.05], filter_type: "highpass", hz: [3000, 5000], q: 0.7, duration_seconds: 0.04, gain: 0.02 },
  },
};

/** The surface each terrain type is underfoot. */
export const TERRAIN_FOOTSTEP_SURFACES: Readonly<Record<TerrainType, FootstepSurface>> = {
  GRASS: "grass",
  DRY_GRASS: "grass",
  AUTUMN_GRASS: "leaves",
  DIRT: "dirt",
  SAND: "sand",
  OCEAN: "sand",
  SNOW: "snow",
  ICE: "ice",
  STONE: "stone",
  GRAVEL: "gravel",
  COBBLESTONE: "stone",
};

/** The surface each block material is underfoot. */
export const BLOCK_FOOTSTEP_SURFACES: Readonly<Record<BlockMaterial, FootstepSurface>> = {
  earth: "dirt",
  stone: "stone",
  wood: "wood",
  foliage: "leaves",
};
