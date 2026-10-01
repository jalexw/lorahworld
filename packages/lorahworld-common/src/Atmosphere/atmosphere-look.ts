// atmosphere-look.ts
//
// Resolves what the client should actually draw for a world right now — sky
// color, fog, light intensities, precipitation, how strongly the sun and the
// stars show — from three inputs: the world's atmosphere type (fixed per
// world), its current weather (live, from `timeSync`) and how much daylight
// the world receives (from its clock; see `getDaylightFactor` in
// `WorldTime.ts`). Pure math over the registry tables so it can be unit
// tested without a renderer; the client just eases its scene toward the
// result every frame.

import {
  getAtmosphereTypeDefinition,
  type AtmosphereTypeId,
  type HexColor,
  type IAtmosphereFog,
} from "./AtmosphereType";
import {
  getWeatherConditionDefinition,
  type PrecipitationKind,
  type WeatherCondition,
} from "./WeatherCondition";
import { resolveCelestialVisibility } from "./celestial-visibility";

/** A color as three channels in [0, 1]. */
export type RgbColor = readonly [r: number, g: number, b: number];

/** The flat grey every overcast sky is pulled toward, day or night. */
export const OVERCAST_SKY_DAY: RgbColor = hexToRgb("#8e959c");
export const OVERCAST_SKY_NIGHT: RgbColor = hexToRgb("#07080c");

export function hexToRgb(hex: HexColor | string): RgbColor {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) {
    throw new TypeError(`Expected a '#rrggbb' hex color, received '${hex}'!`);
  }
  const value: number = Number.parseInt(match[1]!, 16);
  return [
    ((value >> 16) & 0xff) / 255,
    ((value >> 8) & 0xff) / 255,
    (value & 0xff) / 255,
  ];
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** Linear blend that lands exactly on its endpoints at t = 0 and t = 1. */
export function lerp(from: number, to: number, t: number): number {
  if (t <= 0) {
    return from;
  }
  if (t >= 1) {
    return to;
  }
  return from + (to - from) * t;
}

export function lerpRgb(from: RgbColor, to: RgbColor, t: number): RgbColor {
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];
}

export interface IResolvedAtmosphereLook {
  /** Scene background (and fog) color. */
  sky: RgbColor;
  ambient_intensity: number;
  directional_intensity: number;
  /** Distance fog to apply, or null for none. */
  fog: IAtmosphereFog | null;
  precipitation: PrecipitationKind;
  /**
   * How strongly the sun shows, in [0, 1] (0 where the atmosphere has no sun
   * or the weather hides it). Where it sits — and whether it has set — comes
   * from the world's clock, not from here.
   */
  sun_visibility: number;
  /** How strongly the stars show, in [0, 1]: clear nights under an open sky. */
  star_visibility: number;
  /**
   * How much daylight the look was resolved at, after the atmosphere's own
   * rule (a type without a daylight cycle is always 0).
   */
  daylight: number;
}

export interface IResolveAtmosphereLookOpts {
  atmosphere: AtmosphereTypeId;
  weather: WeatherCondition;
  /** Daylight factor in [0, 1] from the world's clock (1 = full day). */
  daylight: number;
}

export function resolveAtmosphereLook(
  opts: IResolveAtmosphereLookOpts,
): IResolvedAtmosphereLook {
  const atmosphere = getAtmosphereTypeDefinition(opts.atmosphere);
  const condition = getWeatherConditionDefinition(opts.weather);
  if (!Number.isFinite(opts.daylight)) {
    throw new RangeError("'daylight' must be a finite number!");
  }
  const daylight: number = atmosphere.daylight_cycle ? clamp01(opts.daylight) : 0;
  const { look } = atmosphere;

  const clearSky: RgbColor = lerpRgb(
    hexToRgb(look.sky_night),
    hexToRgb(look.sky_day),
    daylight,
  );
  const overcastSky: RgbColor = lerpRgb(OVERCAST_SKY_NIGHT, OVERCAST_SKY_DAY, daylight);
  const sky: RgbColor = lerpRgb(clearSky, overcastSky, clamp01(condition.overcast));

  const ambient_intensity: number =
    lerp(look.ambient_night, look.ambient_day, daylight) * condition.light_multiplier;
  const directional_intensity: number =
    lerp(look.directional_night, look.directional_day, daylight) *
    condition.light_multiplier;

  const fog: IAtmosphereFog | null = look.fog
    ? {
        near: look.fog.near * condition.fog_distance_multiplier,
        far: look.fog.far * condition.fog_distance_multiplier,
      }
    : null;

  const celestial = resolveCelestialVisibility({ atmosphere, condition, daylight });

  return {
    sky,
    ambient_intensity,
    directional_intensity,
    fog,
    precipitation: condition.precipitation,
    sun_visibility: celestial.sun,
    star_visibility: celestial.stars,
    daylight,
  };
}
