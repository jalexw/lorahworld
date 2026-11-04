// ambience-mix.ts
//
// The ambience bed's mixer: from what the atmosphere frame says about the
// world round the camera (the weather, the wind, the hour, the ground, the
// water and fires near by, a roof overhead, the plunge under water) to the
// gain and filter of every continuous layer — wind, a peak's whistle, rain,
// surf, a campfire's roar, a fountain's babble, a cave's drone, the rumble
// under water and the low-pass over everything — and how often each kind of occasional call is
// heard (birdsong, crickets, crackles, drips). The bed glides its nodes to
// whatever this returns (`ambience-bed.ts`), so a change of weather is a
// crossfade. Writes into the mix it is given (no allocation per frame).
// Pure.

import type { TerrainType } from "@lorahworld/common/Terrain";
import { MAX_WIND_SPEED } from "@/game/world/atmosphere/wind";
import { MUFFLE_OPEN_HZ } from "../live-audio-api";
import { createAmbienceMix, type IAmbienceInputs, type IAmbienceMix } from "./ambience-mix-state";
import {
  BIRD_HABITAT,
  BIRD_WEATHER,
  birdsongByTimeOfDay,
  clamp01,
  CRICKET_HABITAT,
  CRICKET_WEATHER,
  cricketsByTimeOfDay,
  fountainBurble,
  peakExposure,
  STORM_PRECIPITATION,
  surfSwell,
} from "./ambience-factors";

export { createAmbienceInputs, createAmbienceMix } from "./ambience-mix-state";
export type { IAmbienceInputs, IAmbienceMix } from "./ambience-mix-state";

/** Each layer's gain at its fullest — modest, so the bed sits under the effects. */
export const WIND_MAX_GAIN = 0.6 as const satisfies number;
export const WHISTLE_MAX_GAIN = 0.16 as const satisfies number;
export const RAIN_MAX_GAIN = 0.45 as const satisfies number;
export const SURF_MAX_GAIN = 0.26 as const satisfies number;
export const FIRE_MAX_GAIN = 0.05 as const satisfies number;
export const FOUNTAIN_MAX_GAIN = 0.12 as const satisfies number;
export const DRONE_MAX_GAIN = 0.06 as const satisfies number;
export const RUMBLE_MAX_GAIN = 0.26 as const satisfies number;

/** The low-pass over everything closed right in under water. */
export const MUFFLE_UNDERWATER_HZ = 420 as const satisfies number;

/** How much of a layer is still heard under a roof, and under water. */
const SHELTERED_WIND = 0.4;
const SHELTERED_RAIN = 0.6;
const SHELTERED_SURF = 0.6;
const UNDERWATER_WIND = 0.1;
const UNDERWATER_RAIN = 0.3;
const UNDERWATER_SURF = 0.5;

/** Resolve the mix for the inputs, written into `out`. */
export function resolveAmbienceMix(
  inputs: IAmbienceInputs,
  out: IAmbienceMix = createAmbienceMix(),
): IAmbienceMix {
  const outdoors: number = inputs.atmosphere === "cavern" ? 0 : 1;
  const cavern: number = 1 - outdoors;
  const sheltered: boolean = inputs.sheltered;
  const underwater: boolean = inputs.underwater;
  const wind: number = clamp01(inputs.wind_speed / MAX_WIND_SPEED);
  const gust: number = clamp01(inputs.wind_gust);
  const peak: number = peakExposure(inputs.ground_height);
  const precipitation: number = Math.max(0, Number.isFinite(inputs.precipitation) ? inputs.precipitation : 0);
  const snow: number = clamp01(inputs.snow);

  // Wind: a band of noise rising in level and pitch with its speed, louder
  // on the heights; a thin whistle over the peaks even in still air
  const windLevel: number = Math.min(1.2, (0.06 + 0.94 * wind ** 1.4) * (1 + 0.45 * peak));
  out.wind_gain =
    WIND_MAX_GAIN * windLevel * outdoors * (sheltered ? SHELTERED_WIND : 1) * (underwater ? UNDERWATER_WIND : 1);
  out.wind_hz = (240 + 650 * wind + 160 * gust * wind + 120 * peak) * (sheltered ? 0.7 : 1);
  const whistleLevel: number = clamp01(peak * (0.45 + 0.55 * wind) + 0.25 * wind * wind);
  out.whistle_gain = WHISTLE_MAX_GAIN * whistleLevel * outdoors * (sheltered || underwater ? 0.2 : 1);
  out.whistle_hz = 1000 + 500 * gust + 400 * wind;

  // Rain: a hiss as heavy as the downpour, muffled to a patter under a roof
  const rain: number = clamp01((precipitation * (1 - snow)) / STORM_PRECIPITATION) ** 0.7;
  out.rain_gain =
    RAIN_MAX_GAIN * rain * outdoors * (sheltered ? SHELTERED_RAIN : 1) * (underwater ? UNDERWATER_RAIN : 1);
  out.rain_hz = sheltered ? 650 + 250 * rain : 4200 + 2800 * rain;

  // Surf: breakers rolling in on the swell, louder by open sea
  const water: number = clamp01(inputs.near_water) * (0.45 + 0.55 * clamp01(inputs.water_expanse));
  const swell: number = surfSwell(inputs.time);
  out.surf_gain =
    SURF_MAX_GAIN * water * (0.3 + 0.7 * swell) * (sheltered ? SHELTERED_SURF : 1) * (underwater ? UNDERWATER_SURF : 1);
  out.surf_hz = 320 + 900 * swell;

  // Fires, caves and the deep
  const campfire: number = clamp01(inputs.campfire);
  out.fire_gain = FIRE_MAX_GAIN * campfire;
  // A fountain's babble: bright water, burbling in level and pitch
  const fountain: number = clamp01(inputs.fountain);
  const burble: number = fountainBurble(inputs.time);
  out.fountain_gain = FOUNTAIN_MAX_GAIN * fountain * (0.7 + 0.3 * burble) * (underwater ? UNDERWATER_SURF : 1);
  out.fountain_hz = 1500 + 1000 * burble;
  out.drone_gain = DRONE_MAX_GAIN * cavern;
  out.rumble_gain = underwater ? RUMBLE_MAX_GAIN : 0;
  out.muffle_hz = underwater ? MUFFLE_UNDERWATER_HZ : MUFFLE_OPEN_HZ;

  // The occasional calls
  const ground: TerrainType | null = inputs.ground;
  const audible: number = outdoors * (underwater ? 0 : 1);
  out.birds = clamp01(
    audible *
      birdsongByTimeOfDay(inputs.daylight, inputs.phase) *
      ((ground && BIRD_HABITAT[ground]) || 0) *
      BIRD_WEATHER[inputs.weather] *
      (1 - clamp01(precipitation * 1.5)) *
      (1 - 0.6 * wind) *
      (1 - 0.75 * peak) *
      (sheltered ? 0.35 : 1),
  );
  out.crickets = clamp01(
    audible *
      cricketsByTimeOfDay(inputs.daylight) *
      ((ground && CRICKET_HABITAT[ground]) || 0) *
      CRICKET_WEATHER[inputs.weather] *
      (1 - clamp01(precipitation * 2)) *
      (1 - snow) *
      (1 - 0.7 * wind) *
      (1 - peak) *
      (sheltered ? 0.5 : 1),
  );
  out.crackles = underwater ? 0 : campfire;
  out.drips = underwater ? 0 : cavern;
  return out;
}
