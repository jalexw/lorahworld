// bee-hive.ts — the bee hive: its bees fly out to the flowers around it
// and fill it with honey, faster the more flowers there are.

import { FLOWER_BLOCK_TYPES } from "@/Blocks/flower-block-types";
import type { IFarmBlockDefinition } from "../FarmBlockDefinition";

/** How far (cells, horizontally) a hive's bees fly to find flowers. */
export const BEE_HIVE_FLOWER_RADIUS = 5 as const satisfies number;
/** ...and how far up or down. */
export const BEE_HIVE_FLOWER_VERTICAL_RADIUS = 3 as const satisfies number;
/** Each flower in reach speeds the filling up by this fraction... */
export const BEE_HIVE_BONUS_PER_FLOWER = 0.15 as const satisfies number;
/** ...up to this much in all (twenty flowers: four times the pace). */
export const BEE_HIVE_MAX_FLOWER_BONUS = 3 as const satisfies number;

/**
 * Seconds a hive takes to fill each stage with no flowers near: an empty
 * hive in a flowerless wood is full in six minutes, one in a meadow in
 * a minute and a half.
 */
export const BEE_HIVE_STAGE_GROWTH_SECONDS = 90 as const satisfies number;

/** How much honey a full hive gives before botany skills (inclusive range). */
export const BEE_HIVE_HONEY_RANGE = [1, 2] as const satisfies readonly [number, number];

export const BEE_HIVE_FARM_BLOCK: IFarmBlockDefinition = {
  block_type: "BEE_HIVE",
  kind: "producer",
  display_name: "Bee hive",
  stage_names: ["Empty", "A little honey", "Half full", "Nearly full", "Full of honey"],
  stage_growth_seconds: BEE_HIVE_STAGE_GROWTH_SECONDS,
  boosts: [
    {
      kind: "nearby_blocks",
      label: "Flowers",
      block_types: FLOWER_BLOCK_TYPES,
      radius: BEE_HIVE_FLOWER_RADIUS,
      vertical_radius: BEE_HIVE_FLOWER_VERTICAL_RADIUS,
      bonus_per_block: BEE_HIVE_BONUS_PER_FLOWER,
      max_bonus: BEE_HIVE_MAX_FLOWER_BONUS,
    },
  ],
  harvest: {
    action_name: "Collect honey",
    drops: [
      { item_type_id: "honey", chance: 1, quantity: BEE_HIVE_HONEY_RANGE, yield: "honey" },
    ],
    resets_to_stage: 0,
    skill_tree_id: "botany",
    experience: 20,
  },
};
