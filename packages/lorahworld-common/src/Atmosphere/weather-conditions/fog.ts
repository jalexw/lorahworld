// Fog: a still, grey mist that closes the world in to a few dozen paces.
// The sun shows through it as a pale disc and only the brightest stars
// glimmer at night.

import type { IWeatherConditionDefinition } from "../WeatherCondition";

export const FOG_WEATHER = {
  id: "fog",
  display_name: "Fog",
  description:
    "Fog: a still grey mist closes the world in to a few dozen paces; the sun is a pale disc through it and only the brightest stars glimmer.",
  overcast: 0.45,
  light_multiplier: 0.8,
  fog_distance_multiplier: 0.3,
  celestial_visibility: 0.25,
  precipitation: "none",
  precipitation_intensity: 0,
  cloud_cover: 0.5,
  wind_strength: 0.05,
  lightning_per_minute: 0,
} as const satisfies IWeatherConditionDefinition;
