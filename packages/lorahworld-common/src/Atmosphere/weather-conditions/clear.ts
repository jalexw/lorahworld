// Clear skies: the atmosphere's own colours and full light, a few
// fair-weather clouds and a light breeze.

import type { IWeatherConditionDefinition } from "../WeatherCondition";

export const CLEAR_WEATHER = {
  id: "clear",
  display_name: "Clear",
  description:
    "Clear skies: the atmosphere's own colors and full light, with the sun out by day and stars by night where the sky is open.",
  overcast: 0,
  light_multiplier: 1,
  fog_distance_multiplier: 1,
  celestial_visibility: 1,
  precipitation: "none",
  precipitation_intensity: 0,
  cloud_cover: 0.2,
  wind_strength: 0.25,
  lightning_per_minute: 0,
} as const satisfies IWeatherConditionDefinition;
