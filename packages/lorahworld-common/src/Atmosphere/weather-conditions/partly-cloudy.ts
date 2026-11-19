// Partly cloudy: white clouds drifting across a blue sky. The sun slips
// behind one now and then and the light barely dims; nothing falls and the
// view stays as far as on a clear day.

import type { IWeatherConditionDefinition } from "../WeatherCondition";

export const PARTLY_CLOUDY_WEATHER = {
  id: "partly_cloudy",
  display_name: "Partly Cloudy",
  description:
    "Partly cloudy: white clouds drift across a blue sky and now and then cover the sun, but the light stays bright and the view as far as on a clear day.",
  overcast: 0.15,
  light_multiplier: 0.95,
  fog_distance_multiplier: 1,
  celestial_visibility: 0.85,
  precipitation: "none",
  precipitation_intensity: 0,
  cloud_cover: 0.45,
  wind_strength: 0.3,
  lightning_per_minute: 0,
} as const satisfies IWeatherConditionDefinition;
