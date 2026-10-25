// Overcast: the sky greys over behind a deck of cloud and the light
// softens, but nothing falls.

import type { IWeatherConditionDefinition } from "../WeatherCondition";

export const CLOUDY_WEATHER = {
  id: "cloudy",
  display_name: "Cloudy",
  description:
    "Overcast: the sky greys over behind the clouds, hiding the sun and stars, and the light softens, but nothing falls.",
  overcast: 0.65,
  light_multiplier: 0.75,
  fog_distance_multiplier: 0.8,
  celestial_visibility: 0,
  precipitation: "none",
  precipitation_intensity: 0,
  cloud_cover: 0.75,
  wind_strength: 0.4,
  lightning_per_minute: 0,
} as const satisfies IWeatherConditionDefinition;
