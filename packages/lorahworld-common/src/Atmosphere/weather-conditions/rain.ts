// Rain: a dark overcast sky, dim light, close fog and falling rain (snow
// over cold ground).

import type { IWeatherConditionDefinition } from "../WeatherCondition";

export const RAIN_WEATHER = {
  id: "rain",
  display_name: "Rain",
  description:
    "Rain: a dark overcast sky, dim light, close fog and falling rain — snow over snowfields, ice and high peaks.",
  overcast: 0.9,
  light_multiplier: 0.55,
  fog_distance_multiplier: 0.55,
  celestial_visibility: 0,
  precipitation: "rain",
  precipitation_intensity: 1,
  cloud_cover: 0.95,
  wind_strength: 0.55,
  lightning_per_minute: 0,
} as const satisfies IWeatherConditionDefinition;
