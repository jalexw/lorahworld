// A thunderstorm: a black sky, a downpour driven by a gale, and lightning
// flashing across it with thunder rolling after.

import type { IWeatherConditionDefinition } from "../WeatherCondition";

export const STORM_WEATHER = {
  id: "storm",
  display_name: "Thunderstorm",
  description:
    "A thunderstorm: a black sky, a downpour driven slantwise by a gale, and lightning flashing through it with thunder rolling after.",
  overcast: 1,
  light_multiplier: 0.4,
  fog_distance_multiplier: 0.45,
  celestial_visibility: 0,
  precipitation: "rain",
  precipitation_intensity: 1.6,
  cloud_cover: 1,
  wind_strength: 1,
  lightning_per_minute: 5,
} as const satisfies IWeatherConditionDefinition;
