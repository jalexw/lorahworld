// atmosphere-look.ts
//
// Resolves what the client should actually draw for a world right now — the
// sky at the horizon and overhead, the dusk glow, fog, light intensities,
// precipitation, clouds, wind and lightning, how strongly the sun, moon and
// stars show — from the world's atmosphere type (fixed per world), its
// current weather (live, from `timeSync`), how much daylight the world
// receives (from its clock; see `getDaylightFactor` in `WorldTime.ts`) and,
// optionally, the time-of-day phase (for the dawn mist), the moon's cycle and
// how far the client can see (for the view fog). Pure math over the registry
// tables so it can be unit tested without a renderer; the client just eases
// its scene toward the result every frame.

import {
  getAtmosphereTypeDefinition,
  type AtmosphereTypeId,
  type IAtmosphereFog,
} from "./AtmosphereType";
import {
  getWeatherConditionDefinition,
  type PrecipitationKind,
  type WeatherCondition,
} from "./WeatherCondition";
import { resolveCelestialVisibility } from "./celestial-visibility";
import { getDawnMistFactor, resolveAtmosphereFog } from "./atmosphere-fog";
import { getMoonIllumination } from "./moon";
import {
  clamp01,
  hexToRgb,
  lerp,
  lerpRgb,
  smoothstep,
  OVERCAST_SKY_DAY,
  OVERCAST_SKY_NIGHT,
  OVERCAST_ZENITH_DAY,
  OVERCAST_ZENITH_NIGHT,
  type RgbColor,
} from "./sky-color";

export {
  hexToRgb,
  lerp,
  lerpRgb,
  OVERCAST_SKY_DAY,
  OVERCAST_SKY_NIGHT,
  OVERCAST_ZENITH_DAY,
  OVERCAST_ZENITH_NIGHT,
  type RgbColor,
} from "./sky-color";

/**
 * How far from the sun on the horizon (as |daylight − 0.5|, the daylight
 * being exactly 0.5 with the sun on the horizon) the dusk glow still shows.
 */
export const DUSK_GLOW_DAYLIGHT_REACH = 0.45 as const satisfies number;
/** How much of the dusk glow warms the horizon (and so the fog) all round. */
export const DUSK_GLOW_HORIZON_TINT = 0.3 as const satisfies number;
/** How much an overcast sky dulls the dusk glow (1 = cloud kills it outright). */
export const DUSK_GLOW_OVERCAST_DAMPING = 0.85 as const satisfies number;
/** Ambient light a full moon adds to a clear night. */
export const MOONLIGHT_AMBIENT = 0.1 as const satisfies number;

export interface IResolvedAtmosphereLook {
  /** The sky at the horizon: the scene background and the fog's color. */
  sky: RgbColor;
  /** The sky overhead. */
  zenith: RgbColor;
  /** The glow round the sun as it rises and sets, and how strongly it shows. */
  dusk_glow: RgbColor;
  dusk_glow_strength: number;
  ambient_intensity: number;
  directional_intensity: number;
  /** Distance fog to apply, or null for none. */
  fog: IAtmosphereFog | null;
  /** The morning mist's share of the fog distances right now, in [0, 1]. */
  mist: number;
  precipitation: PrecipitationKind;
  precipitation_intensity: number;
  /** The weather's overcast blend, in [0, 1]. */
  overcast: number;
  /** Clouds drawn over an open sky, in [0, 1] (0 where there is no sky). */
  cloud_cover: number;
  /** Wind strength in [0, 1] (0 where there is no open sky). */
  wind_strength: number;
  /** Lightning strikes per minute (0 where there is no open sky). */
  lightning_per_minute: number;
  /**
   * How strongly the sun shows, in [0, 1] (0 where the atmosphere has no sun
   * or the weather hides it). Where it sits — and whether it has set — comes
   * from the world's clock, not from here.
   */
  sun_visibility: number;
  /** How strongly the stars show, in [0, 1]: clear nights under an open sky. */
  star_visibility: number;
  /** How strongly the moon shows, in [0, 1] (its lit share is drawn by phase). */
  moon_visibility: number;
  /** The moonlight falling on the world, in [0, 1]: a clear night under a full moon is 1. */
  moon_light: number;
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
  /** Time-of-day phase (0 sunrise) — enables the dawn mist. */
  phase?: number;
  /** The moon's cycle phase (0 new, 0.5 full; see `moon.ts`) — enables moonlight. */
  moon_cycle_phase?: number;
  /** How far the client sees, in world units — enables the view fog. */
  view_distance?: number;
}

/** How strongly the dusk glow shows at a daylight factor, before cloud dulls it. */
export function getDuskGlowFactor(daylight: number): number {
  return 1 - smoothstep(0, DUSK_GLOW_DAYLIGHT_REACH, Math.abs(daylight - 0.5));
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
  const overcast: number = clamp01(condition.overcast);
  const hasOpenSky: boolean = look.sun || look.stars || look.moon;

  const dusk_glow: RgbColor = hexToRgb(look.dusk_glow);
  const dusk_glow_strength: number = atmosphere.daylight_cycle && hasOpenSky
    ? getDuskGlowFactor(daylight) * (1 - overcast * DUSK_GLOW_OVERCAST_DAMPING)
    : 0;

  const clearSky: RgbColor = lerpRgb(
    hexToRgb(look.sky_night),
    hexToRgb(look.sky_day),
    daylight,
  );
  const overcastSky: RgbColor = lerpRgb(OVERCAST_SKY_NIGHT, OVERCAST_SKY_DAY, daylight);
  const sky: RgbColor = lerpRgb(
    lerpRgb(clearSky, overcastSky, overcast),
    dusk_glow,
    dusk_glow_strength * DUSK_GLOW_HORIZON_TINT,
  );
  const clearZenith: RgbColor = lerpRgb(
    hexToRgb(look.zenith_night),
    hexToRgb(look.zenith_day),
    daylight,
  );
  const overcastZenith: RgbColor = lerpRgb(OVERCAST_ZENITH_NIGHT, OVERCAST_ZENITH_DAY, daylight);
  const zenith: RgbColor = lerpRgb(clearZenith, overcastZenith, overcast);

  const celestial = resolveCelestialVisibility({ atmosphere, condition, daylight });
  const illumination: number =
    typeof opts.moon_cycle_phase === "number" && Number.isFinite(opts.moon_cycle_phase)
      ? getMoonIllumination(opts.moon_cycle_phase)
      : 0;
  const moon_light: number = celestial.moon * illumination * (1 - daylight);

  const ambient_intensity: number =
    lerp(look.ambient_night, look.ambient_day, daylight) * condition.light_multiplier +
    MOONLIGHT_AMBIENT * moon_light;
  const directional_intensity: number =
    lerp(look.directional_night, look.directional_day, daylight) *
    condition.light_multiplier;

  const mist: number =
    typeof opts.phase === "number" && atmosphere.daylight_cycle
      ? clamp01(look.dawn_mist) * getDawnMistFactor(opts.phase)
      : 0;
  const fog: IAtmosphereFog | null = resolveAtmosphereFog({
    look,
    fog_distance_multiplier: condition.fog_distance_multiplier,
    view_distance: opts.view_distance,
    mist,
  });

  return {
    sky,
    zenith,
    dusk_glow,
    dusk_glow_strength,
    ambient_intensity,
    directional_intensity,
    fog,
    mist: fog ? mist : 0,
    precipitation: condition.precipitation,
    precipitation_intensity: condition.precipitation === "none" ? 0 : condition.precipitation_intensity,
    overcast,
    cloud_cover: hasOpenSky ? clamp01(condition.cloud_cover) : 0,
    wind_strength: hasOpenSky ? clamp01(condition.wind_strength) : 0,
    lightning_per_minute: hasOpenSky ? Math.max(0, condition.lightning_per_minute) : 0,
    sun_visibility: celestial.sun,
    star_visibility: celestial.stars,
    moon_visibility: celestial.moon,
    moon_light,
    daylight,
  };
}
