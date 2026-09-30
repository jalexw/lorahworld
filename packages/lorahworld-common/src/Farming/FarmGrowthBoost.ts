// FarmGrowthBoost.ts
//
// What makes a growing block grow faster, as data. Each boost adds a
// fraction to the block's growth rate (1 = the base pace, so a +1 boost
// doubles it); the farming step sums a block's boosts from its
// surroundings every time it grows (see `farm-growth.ts`).

import type { BlockType } from "@/Blocks/BlockType";
import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";

/**
 * Blocks of the listed types within reach of the growing block — flowers
 * around a bee hive. Each one found adds `bonus_per_block`, up to
 * `max_bonus` in all. Reach is a box: `radius` cells out horizontally
 * (Chebyshev) and `vertical_radius` up and down.
 */
export interface INearbyBlocksGrowthBoost {
  readonly kind: "nearby_blocks";
  /** What the blocks are, for the wiki and the HUD ("Flowers"). */
  readonly label: string;
  readonly block_types: readonly BlockType[];
  readonly radius: number;
  readonly vertical_radius: number;
  readonly bonus_per_block: number;
  readonly max_bonus: number;
}

/**
 * Open water within `radius` cells (Chebyshev, horizontally) of the
 * growing block, at most `max_depth` cells below it (the sea beside a
 * beach farm) and never above it: adds `bonus`.
 */
export interface INearbyWaterGrowthBoost {
  readonly kind: "nearby_water";
  readonly radius: number;
  readonly max_depth: number;
  readonly bonus: number;
}

/** The world's weather being `weather` (rain watering a crop): adds `bonus`. */
export interface IWeatherGrowthBoost {
  readonly kind: "weather";
  readonly weather: WeatherCondition;
  readonly bonus: number;
}

export type TFarmGrowthBoost =
  | INearbyBlocksGrowthBoost
  | INearbyWaterGrowthBoost
  | IWeatherGrowthBoost;

export type FarmGrowthBoostKind = TFarmGrowthBoost["kind"];
