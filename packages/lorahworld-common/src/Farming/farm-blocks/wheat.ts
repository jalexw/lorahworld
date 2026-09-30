// wheat.ts — the wheat crop: sown on tilled soil, it grows from green
// sprouts to golden ears, faster near open water and in the rain.

import type { IFarmBlockDefinition } from "../FarmBlockDefinition";

/** How far (cells, horizontally) open water waters a wheat crop. */
export const WHEAT_WATER_RADIUS = 4 as const satisfies number;
/** How far below the crop the water may lie (the sea beside a beach farm). */
export const WHEAT_WATER_MAX_DEPTH = 2 as const satisfies number;
/** Water in reach speeds the growth up by this fraction (twice the pace). */
export const WHEAT_WATER_BONUS = 1 as const satisfies number;
/** Rain speeds it up by this fraction, near water or not. */
export const WHEAT_RAIN_BONUS = 0.5 as const satisfies number;

/**
 * Seconds wheat takes to grow each stage at the base pace: sown to ripe in
 * five minutes on dry land, half that beside water.
 */
export const WHEAT_STAGE_GROWTH_SECONDS = 75 as const satisfies number;

/** Grain a ripe crop yields before botany skills (inclusive range). */
export const WHEAT_GRAIN_RANGE = [1, 2] as const satisfies readonly [number, number];
/** How often a harvest saves seed on top of the replanting, and how much. */
export const WHEAT_SEED_CHANCE = 0.75 as const satisfies number;
export const WHEAT_SEED_RANGE = [1, 2] as const satisfies readonly [number, number];

export const WHEAT_FARM_BLOCK: IFarmBlockDefinition = {
  block_type: "WHEAT",
  kind: "crop",
  display_name: "Wheat",
  stage_names: ["Sprouts", "Seedlings", "Young wheat", "Turning gold", "Ripe"],
  stage_growth_seconds: WHEAT_STAGE_GROWTH_SECONDS,
  boosts: [
    {
      kind: "nearby_water",
      radius: WHEAT_WATER_RADIUS,
      max_depth: WHEAT_WATER_MAX_DEPTH,
      bonus: WHEAT_WATER_BONUS,
    },
    { kind: "weather", weather: "rain", bonus: WHEAT_RAIN_BONUS },
  ],
  harvest: {
    action_name: "Harvest",
    drops: [
      { item_type_id: "wheat", chance: 1, quantity: WHEAT_GRAIN_RANGE, yield: "crop" },
      {
        item_type_id: "wheat_seeds",
        chance: WHEAT_SEED_CHANCE,
        quantity: WHEAT_SEED_RANGE,
        yield: "seeds",
      },
    ],
    resets_to_stage: 0,
    skill_tree_id: "botany",
    experience: 8,
  },
  soil_block: "TILLED_SOIL",
};
