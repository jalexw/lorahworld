// moon-monster-spawns.ts
//
// What the moon does to the night's monsters. The game loop stamps the
// world's clock onto the state every tick (`world_time_ms`, beside
// `daylight_cycle`); from it `getMoonMonsterSpawnMultiplier` (see
// `Atmosphere/moon.ts`) reads tonight's moon — more monsters through a
// blood moon night, a few less in an ordinary full moon's light — and the
// ambient spawner (`spawn-mobs.ts`) scales its hostile population cap and
// its pace by it (`Combat/moonlit-mob-spawning.ts`). Only a world whose
// sky has a moon and a day/night cycle feels it: a cavern's monsters never
// see the moon. An ordinary full moon only keeps monsters in by its light,
// so cloud takes that away (the weather's `celestial_visibility`); a blood
// moon's monsters come out whatever the weather.

import { getAtmosphereTypeDefinition } from "@/Atmosphere/AtmosphereType";
import { getMoonMonsterSpawnMultiplier } from "@/Atmosphere/moon";
import { getWeatherConditionDefinition } from "@/Atmosphere/WeatherCondition";
import { getWorldDayLengthMs, type IWorldDayLengthConfig } from "@/WorldTime";
import type { ILorahworldServerGameState } from "../game-state-schema";

/** The slice of the game state the moon's effect is read from. */
export type TMoonSpawnState = Pick<
  ILorahworldServerGameState,
  "atmosphere" | "weather" | "world_time_ms"
>;

/**
 * Tonight's moon's multiplier on the monsters for a world: 1 unless the
 * world's clock has been stamped onto the state and its atmosphere has a
 * moon that rises and sets with the day; a full moon's lowering of it
 * thinned by cloud.
 */
export function resolveMoonMonsterSpawnMultiplier(
  state: TMoonSpawnState,
  config: IWorldDayLengthConfig,
): number {
  if (typeof state.world_time_ms !== "number") {
    return 1;
  }
  const atmosphere = getAtmosphereTypeDefinition(state.atmosphere);
  if (!atmosphere.look.moon || !atmosphere.daylight_cycle) {
    return 1;
  }
  const multiplier: number = getMoonMonsterSpawnMultiplier(
    state.world_time_ms,
    getWorldDayLengthMs(config),
  );
  if (multiplier >= 1) {
    return multiplier;
  }
  // The full moon's light, only as much of it as the weather lets through
  const { celestial_visibility } = getWeatherConditionDefinition(state.weather);
  const clearness: number = Math.min(1, Math.max(0, celestial_visibility));
  return 1 - (1 - multiplier) * clearness;
}
