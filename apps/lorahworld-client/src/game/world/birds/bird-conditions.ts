// bird-conditions.ts
//
// When the birds and the bats are out, from the atmosphere frame: the
// day's birds with the daylight (none at night), thinned in fog and gone in
// rain or a storm; bats from dusk through the night, and always
// underground; nothing at all under water. Everything here is read off the
// world's clock and weather — never the client's view distance or eased
// fog — so every client in a world rolls the same flocks. Pure.

import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { IAtmosphereFrame } from "../atmosphere/atmosphere-frame";
import { smoothstep } from "./bird-math";

export type TBirdConditionsInput = Pick<
  IAtmosphereFrame,
  "has_world_clock" | "atmosphere" | "weather" | "daylight" | "phase" | "underwater"
>;

export interface IBirdConditions {
  /** Nothing is drawn: under water, or before the world's clock is known. */
  hidden: boolean;
  /** Underground (the cavern atmosphere): no birds, bats always about. */
  cavern: boolean;
  /** How far the day's birds are out, in [0, 1]: daylight times the weather's share. */
  day: number;
  /** How far the bats are out, in [0, 1]. */
  night: number;
  /** How strongly the roosting kinds are drawn home to their nests, in [0, 1] (the evening). */
  roost: number;
}

export function createBirdConditions(): IBirdConditions {
  return { hidden: true, cavern: false, day: 0, night: 0, roost: 0 };
}

/** How much of the day's birds each weather leaves flying: fewer in fog, none in the wet. */
export const WEATHER_BIRD_SHARE: Readonly<Record<WeatherCondition, number>> = {
  clear: 1,
  partly_cloudy: 1,
  cloudy: 0.8,
  fog: 0.35,
  rain: 0,
  storm: 0,
};

/** ...and of the bats. */
export const WEATHER_BAT_SHARE: Readonly<Record<WeatherCondition, number>> = {
  clear: 1,
  partly_cloudy: 1,
  cloudy: 1,
  fog: 0.6,
  rain: 0.15,
  storm: 0,
};

/** The daylight over which the day's birds come out (dawn) and go in (dusk). */
export const BIRD_DAYLIGHT_RANGE = [0.3, 0.7] as const satisfies readonly [number, number];
/** The daylight under which the bats come out. */
export const BAT_DAYLIGHT_RANGE = [0.2, 0.55] as const satisfies readonly [number, number];
/** The evening phases over which the roosting kinds turn for home (sunset is 0.5). */
export const ROOST_PHASE_RANGE = [0.38, 0.45] as const satisfies readonly [number, number];

/** The conditions for a frame, written into `out` (a fresh object by default). */
export function resolveBirdConditions(
  frame: TBirdConditionsInput,
  out: IBirdConditions = createBirdConditions(),
): IBirdConditions {
  out.hidden = !frame.has_world_clock || frame.underwater;
  if (frame.atmosphere === "cavern") {
    out.cavern = true;
    out.day = 0;
    out.night = 1;
    out.roost = 0;
    return out;
  }
  const daylight: number = Number.isFinite(frame.daylight) ? frame.daylight : 1;
  out.cavern = false;
  out.day =
    smoothstep(BIRD_DAYLIGHT_RANGE[0], BIRD_DAYLIGHT_RANGE[1], daylight) *
    (WEATHER_BIRD_SHARE[frame.weather] ?? 1);
  out.night =
    (1 - smoothstep(BAT_DAYLIGHT_RANGE[0], BAT_DAYLIGHT_RANGE[1], daylight)) *
    (WEATHER_BAT_SHARE[frame.weather] ?? 1);
  // Only the evening's run up to sunset; the morning's phases never roost
  out.roost = frame.phase < 0.5 ? smoothstep(ROOST_PHASE_RANGE[0], ROOST_PHASE_RANGE[1], frame.phase) : 0;
  return out;
}
