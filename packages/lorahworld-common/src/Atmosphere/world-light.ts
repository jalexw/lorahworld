// world-light.ts
//
// How much light a world is receiving right now, as one number in [0, 1],
// from the same inputs the client's sky is drawn from: the world's
// atmosphere type (a cavern never sees daylight), its weather (cloud and
// rain dim the day) and its time-of-day phase (see `getDaylightFactor` in
// `WorldTime.ts`). The server's mob spawner reads it to decide whether it is
// dark enough for monsters to come out, or light enough for animals to
// graze (see `Combat/mob-spawn-pool.ts`).

import { getDaylightFactor } from "@/WorldTime";
import {
  getAtmosphereTypeDefinition,
  type AtmosphereTypeId,
} from "./AtmosphereType";
import {
  getWeatherConditionDefinition,
  type WeatherCondition,
} from "./WeatherCondition";

/**
 * Below this light level a world counts as dark. Under clear skies that is
 * just after sunset until just before sunrise; rain dims the day enough to
 * pull dusk a little earlier. A cavern is dark around the clock.
 */
export const DARKNESS_LIGHT_LEVEL = 0.3 as const satisfies number;

/** What a world's light level is worked out from (a game state satisfies it). */
export interface IWorldLightSource {
  atmosphere: AtmosphereTypeId;
  weather: WeatherCondition;
  /**
   * The world's daylight cycle phase (0 sunrise, 0.25 noon, 0.5 sunset,
   * 0.75 midnight), stamped onto the game state every tick from the world's
   * clock. Absent — a bare state no clock has been read into — counts as
   * night.
   */
  daylight_cycle?: number;
}

/**
 * The world's light level in [0, 1]: the daylight its atmosphere lets
 * through at this time of day (none for an atmosphere without a daylight
 * cycle), dimmed by the weather's light multiplier.
 */
export function getWorldLightLevel(source: IWorldLightSource): number {
  const atmosphere = getAtmosphereTypeDefinition(source.atmosphere);
  const daylight: number =
    atmosphere.daylight_cycle && typeof source.daylight_cycle === "number"
      ? getDaylightFactor(source.daylight_cycle)
      : 0;
  return daylight * getWeatherConditionDefinition(source.weather).light_multiplier;
}

/** Whether the world is dark right now (below {@link DARKNESS_LIGHT_LEVEL}). */
export function isWorldDark(source: IWorldLightSource): boolean {
  return getWorldLightLevel(source) < DARKNESS_LIGHT_LEVEL;
}
