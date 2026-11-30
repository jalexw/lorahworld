// fishing-water.ts
//
// What kind of water a float lies in, which decides what bites (see the
// catch registry's habitats): how deep it is there, whether it is cold —
// snow or ice in sight of the float, the frozen north's lakes and seas —,
// whether it is night and whether it is raining.

import type { TerrainType } from "@/Terrain";
import { FISHING_DEEP_WATER_DEPTH } from "./fishing-constants";

export type FishingWaterDepth = "shallow" | "deep";
export type FishingWaterClimate = "mild" | "cold";
export type FishingTimeOfDay = "day" | "night";

export interface IFishingWater {
  /** How deep the water is at the float. */
  depth: number;
  climate: FishingWaterClimate;
  time: FishingTimeOfDay;
  /** Rain or snow falling on the water (bites come sooner). */
  raining: boolean;
}

/** The surfaces that make the water near them cold. */
export const COLD_WATER_TERRAIN_TYPES: readonly TerrainType[] = ["SNOW", "ICE"];

export function fishingWaterDepthBand(depth: number): FishingWaterDepth {
  return depth >= FISHING_DEEP_WATER_DEPTH ? "deep" : "shallow";
}

/** Cold when any of the surfaces round the float is snow or ice. */
export function classifyFishingClimate(
  surfaces: Iterable<TerrainType | null>,
): FishingWaterClimate {
  for (const surface of surfaces) {
    if (surface !== null && COLD_WATER_TERRAIN_TYPES.includes(surface)) {
      return "cold";
    }
  }
  return "mild";
}

/**
 * Night by the world's clock (its daylight cycle phase: 0 sunrise, 0.25
 * noon, 0.5 sunset, 0.75 midnight), from a little after sunset to a little
 * before sunrise. A world with no clock read into it fishes by day.
 */
export function fishingTimeOfDay(daylight_cycle: number | undefined): FishingTimeOfDay {
  if (daylight_cycle === undefined || !Number.isFinite(daylight_cycle)) {
    return "day";
  }
  const phase: number = ((daylight_cycle % 1) + 1) % 1;
  return phase >= 0.53 && phase < 0.97 ? "night" : "day";
}

/**
 * The points round a float to look at the ground for snow and ice: the
 * float itself and two rings about it.
 */
export function fishingClimateSamplePoints(
  x: number,
  z: number,
  radius: number,
): Array<readonly [number, number]> {
  const points: Array<readonly [number, number]> = [[x, z]];
  for (const ring of [radius / 2, radius]) {
    for (let i = 0; i < 8; i++) {
      const angle: number = (i / 8) * Math.PI * 2;
      points.push([x + Math.cos(angle) * ring, z + Math.sin(angle) * ring]);
    }
  }
  return points;
}
