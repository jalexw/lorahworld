// WeatherCondition.ts
//
// The weather a world can be having right now. Weather is live, server-owned
// state (see `weather-simulation.ts`): the world's game state carries the
// current condition, the simulation rolls it forward on the schedule its
// atmosphere type allows, and every `timeSync` announces it so clients render
// it. Which conditions a world can ever be in — and how often they change — is
// decided by the world's atmosphere type (`AtmosphereType.ts`), not here.
// The entries themselves live one per file in `weather-conditions/`.

import type { z as zod } from "zod";
import { CLEAR_WEATHER } from "./weather-conditions/clear";
import { CLOUDY_WEATHER } from "./weather-conditions/cloudy";
import { PARTLY_CLOUDY_WEATHER } from "./weather-conditions/partly-cloudy";
import { FOG_WEATHER } from "./weather-conditions/fog";
import { RAIN_WEATHER } from "./weather-conditions/rain";
import { STORM_WEATHER } from "./weather-conditions/storm";

export const WEATHER_CONDITIONS = [
  "clear",
  "partly_cloudy",
  "cloudy",
  "fog",
  "rain",
  "storm",
] as const satisfies readonly string[];

export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number];

export function isValidWeatherCondition(val: string): val is WeatherCondition {
  return (
    WEATHER_CONDITIONS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createWeatherConditionSchema(z: typeof zod) {
  return z.enum(WEATHER_CONDITIONS);
}

/** What falls from the sky under a weather condition. */
export type PrecipitationKind = "none" | "rain";

/**
 * How a weather condition changes the look of the atmosphere it happens in.
 * The atmosphere type supplies the base look (sky colors, fog, light); the
 * condition dims and greys it and decides what precipitates. Values are
 * blend factors the client interpolates between as the weather changes.
 */
export interface IWeatherConditionDefinition {
  id: WeatherCondition;
  display_name: string;
  description: string;
  /**
   * How far the sky is pulled toward flat overcast grey, in [0, 1]: 0 leaves
   * the atmosphere's own sky color, 1 replaces it entirely.
   */
  overcast: number;
  /** Multiplier on the atmosphere's light intensities (1 = unchanged). */
  light_multiplier: number;
  /**
   * Multiplier on the atmosphere's fog distances (1 = unchanged, smaller
   * pulls the fog in closer). Ignored by atmospheres without fog.
   */
  fog_distance_multiplier: number;
  /**
   * How much of the sun and stars shows through, in [0, 1]: 1 in clear
   * weather, 0 once cloud covers them. Only matters in atmospheres that have
   * a sun or stars at all.
   */
  celestial_visibility: number;
  precipitation: PrecipitationKind;
  /**
   * How hard it comes down, relative to ordinary rain (1): 0 when nothing
   * falls, above 1 for a downpour. The client scales its rain (or snow —
   * precipitation falls as snow over cold ground, see the client's
   * `snow-fraction.ts`) by it.
   */
  precipitation_intensity: number;
  /**
   * How much of the sky is covered by drawn clouds, in [0, 1]: a few
   * fair-weather clouds under clear skies, a solid deck in a storm.
   */
  cloud_cover: number;
  /**
   * How hard the wind blows, in [0, 1]: what the clouds drift, the rain
   * slants, the grass sways and the wind's sound howls by (the direction
   * and the gusts come from the world's clock — see the client's `wind.ts`).
   */
  wind_strength: number;
  /** Lightning strikes per minute, on average (0 for none). */
  lightning_per_minute: number;
}

export const WEATHER_CONDITION_DEFINITIONS: Readonly<
  Record<WeatherCondition, IWeatherConditionDefinition>
> = Object.freeze({
  clear: CLEAR_WEATHER,
  partly_cloudy: PARTLY_CLOUDY_WEATHER,
  cloudy: CLOUDY_WEATHER,
  fog: FOG_WEATHER,
  rain: RAIN_WEATHER,
  storm: STORM_WEATHER,
});

export function getWeatherConditionDefinition(
  condition: WeatherCondition,
): IWeatherConditionDefinition {
  const definition = WEATHER_CONDITION_DEFINITIONS[condition];
  if (!definition) {
    throw new Error(`Unknown weather condition: '${condition}'`);
  }
  return definition;
}

export function listWeatherConditionDefinitions(): readonly IWeatherConditionDefinition[] {
  return WEATHER_CONDITIONS.map(getWeatherConditionDefinition);
}
