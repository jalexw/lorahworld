// WeatherCondition.ts
//
// The weather a world can be having right now. Weather is live, server-owned
// state (see `weather-simulation.ts`): the world's game state carries the
// current condition, the simulation rolls it forward on the schedule its
// atmosphere type allows, and every `timeSync` announces it so clients render
// it. Which conditions a world can ever be in — and how often they change — is
// decided by the world's atmosphere type (`AtmosphereType.ts`), not here.

import type { z as zod } from "zod";

export const WEATHER_CONDITIONS = [
  "clear",
  "cloudy",
  "rain",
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
}

export const WEATHER_CONDITION_DEFINITIONS: Readonly<
  Record<WeatherCondition, IWeatherConditionDefinition>
> = Object.freeze({
  clear: {
    id: "clear",
    display_name: "Clear",
    description:
      "Clear skies: the atmosphere's own colors and full light, with the sun out by day and stars by night where the sky is open.",
    overcast: 0,
    light_multiplier: 1,
    fog_distance_multiplier: 1,
    celestial_visibility: 1,
    precipitation: "none",
  },
  cloudy: {
    id: "cloudy",
    display_name: "Cloudy",
    description:
      "Overcast: the sky greys over, hiding the sun and stars, and the light softens, but nothing falls.",
    overcast: 0.65,
    light_multiplier: 0.75,
    fog_distance_multiplier: 0.8,
    celestial_visibility: 0,
    precipitation: "none",
  },
  rain: {
    id: "rain",
    display_name: "Rain",
    description:
      "Rain: a dark overcast sky, dim light, close fog and falling rain.",
    overcast: 0.9,
    light_multiplier: 0.55,
    fog_distance_multiplier: 0.55,
    celestial_visibility: 0,
    precipitation: "rain",
  },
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
