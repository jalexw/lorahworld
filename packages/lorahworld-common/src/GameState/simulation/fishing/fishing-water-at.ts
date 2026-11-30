// fishing-water-at.ts
//
// The water a float lies in, read off the live game state: its depth to
// the bed (or a block standing in it), whether snow or ice lies near (cold
// water), the time of day by the world's clock and the weather.

import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { floorHeightBelow } from "@/physics/collision/point-queries";
import { getWeatherConditionDefinition } from "@/Atmosphere/WeatherCondition";
import {
  FISHING_COLD_WATER_RADIUS,
  classifyFishingClimate,
  fishingClimateSamplePoints,
  fishingTimeOfDay,
  type IFishingWater,
} from "@/Fishing";
import { surfaceTerrainTypeAt } from "../../surface-terrain";
import type { ILorahworldServerGameState } from "../../game-state-schema";

/** Whether rain or snow is falling in the world. */
export function isWorldRaining(state: Pick<ILorahworldServerGameState, "weather">): boolean {
  return getWeatherConditionDefinition(state.weather).precipitation !== "none";
}

export function fishingWaterAt(
  state: ILorahworldServerGameState,
  chunk_size: number,
  world: IWorldCollision,
  float_position: readonly [number, number, number],
): IFishingWater {
  const [x, level, z] = float_position;
  const floor: number = floorHeightBelow(world, x, z, level + 0.05);
  return {
    depth: Math.max(0, level - floor),
    climate: classifyFishingClimate(
      fishingClimateSamplePoints(x, z, FISHING_COLD_WATER_RADIUS).map(([px, pz]) =>
        surfaceTerrainTypeAt(state, chunk_size, px, pz),
      ),
    ),
    time: fishingTimeOfDay(state.daylight_cycle),
    raining: isWorldRaining(state),
  };
}
