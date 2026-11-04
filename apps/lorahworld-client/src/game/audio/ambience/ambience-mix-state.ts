// ambience-mix-state.ts
//
// What the ambience mixer (`ambience-mix.ts`) reads and writes: its inputs
// (the world round the listener, from the atmosphere frame and the
// soundscape's probes) and the mix it resolves (every continuous layer's
// gain and cutoff, the low-pass over everything, each occasional call's
// density), with fresh ones to reuse frame after frame. Pure.

import type { AtmosphereTypeId, WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { TerrainType } from "@lorahworld/common/Terrain";
import { MUFFLE_OPEN_HZ } from "../live-audio-api";

export interface IAmbienceInputs {
  atmosphere: AtmosphereTypeId;
  weather: WeatherCondition;
  /** Daylight factor in [0, 1]. */
  daylight: number;
  /** Time-of-day phase: 0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight. */
  phase: number;
  /** Precipitation in [0, ~1.6] (eased), and the share of it falling as snow. */
  precipitation: number;
  snow: number;
  /** Wind speed now (world units per second, gusts included) and the gust in [0, 1]. */
  wind_speed: number;
  wind_gust: number;
  /** A roof or rock overhead, and the camera under open water. */
  sheltered: boolean;
  underwater: boolean;
  /** How close open water is, and how much of the surroundings it covers, each in [0, 1]. */
  near_water: number;
  water_expanse: number;
  /** How close the nearest campfire is, in [0, 1] (1 standing at it). */
  campfire: number;
  /** How close the nearest fountain is, in [0, 1] (1 standing at it). */
  fountain: number;
  /** The ground under the camera, and its height. */
  ground: TerrainType | null;
  ground_height: number;
  /** Seconds on any steady clock, for the surf's swell. */
  time: number;
}

export interface IAmbienceMix {
  wind_gain: number;
  wind_hz: number;
  whistle_gain: number;
  whistle_hz: number;
  rain_gain: number;
  rain_hz: number;
  surf_gain: number;
  surf_hz: number;
  fire_gain: number;
  /** A fountain's babble, and the band it burbles in. */
  fountain_gain: number;
  fountain_hz: number;
  drone_gain: number;
  rumble_gain: number;
  /** The low-pass over the ambience and the effects alike. */
  muffle_hz: number;
  /** How often each occasional call is heard, in [0, 1] (0 never). */
  birds: number;
  crickets: number;
  crackles: number;
  drips: number;
}

export function createAmbienceInputs(): IAmbienceInputs {
  return {
    atmosphere: "overworld",
    weather: "clear",
    daylight: 1,
    phase: 0.25,
    precipitation: 0,
    snow: 0,
    wind_speed: 0,
    wind_gust: 0,
    sheltered: false,
    underwater: false,
    near_water: 0,
    water_expanse: 0,
    campfire: 0,
    fountain: 0,
    ground: null,
    ground_height: 0,
    time: 0,
  };
}

export function createAmbienceMix(): IAmbienceMix {
  return {
    wind_gain: 0,
    wind_hz: 300,
    whistle_gain: 0,
    whistle_hz: 1200,
    rain_gain: 0,
    rain_hz: 5000,
    surf_gain: 0,
    surf_hz: 600,
    fire_gain: 0,
    fountain_gain: 0,
    fountain_hz: 2000,
    drone_gain: 0,
    rumble_gain: 0,
    muffle_hz: MUFFLE_OPEN_HZ,
    birds: 0,
    crickets: 0,
    crackles: 0,
    drips: 0,
  };
}
