// farming-item-types.ts
//
// The farming kit (see `@/Farming`): the hoe that tills the ground, the
// wheat seeds sown on tilled soil and the wheat they grow into, the honey
// a full bee hive gives, and the hive itself, which can be moved next to a
// flower garden. Their icons are pixel-art recipes in the client's
// `game/world/textures/farming-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import type { MiningSpeedTable } from "./block-breaking";
import { BULK_ITEM_MAX_STACK_SIZE, TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const FARMING_ITEM_TYPE_IDS = [
  "hoe",
  "wheat_seeds",
  "wheat",
  "honey",
  "bee_hive",
] as const satisfies readonly ItemTypeId[];

export type FarmingItemTypeId = (typeof FARMING_ITEM_TYPE_IDS)[number];

/** A hoe breaks earth (dirt, tilled soil) this many times faster than a hand. */
export const HOE_MINING_SPEED = {
  earth: 2,
} as const satisfies MiningSpeedTable;

/**
 * Health one pot of honey restores, and how long the mending takes: less
 * than a meal of meat, but sweet and quick.
 */
export const HONEY_HEAL_AMOUNT = 25 as const satisfies number;
export const HONEY_HEAL_DURATION_SECONDS = 3 as const satisfies number;

export const FARMING_ITEM_TYPES: Record<FarmingItemTypeId, ItemTypeDefinition> = {
  hoe: {
    item_type_id: "hoe",
    display_name: "Hoe",
    description:
      "A wooden hoe with a flat iron blade. Right click a flat patch of grass or dirt (or the top of a dirt block) to till it into soil you can sow seeds on. Goblins raid farms for them, or knock one together at a workbench.",
    icon_path: "/items/hoe.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "till" },
    mining_speed: HOE_MINING_SPEED,
  },
  wheat_seeds: {
    item_type_id: "wheat_seeds",
    display_name: "Wheat Seeds",
    description:
      "A pinch of wheat seed, shaken loose from wild grass or saved from a harvest. Right click tilled soil to sow them.",
    icon_path: "/items/wheat_seeds.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "plant", block_type: "WHEAT" },
  },
  wheat: {
    item_type_id: "wheat",
    display_name: "Wheat",
    description:
      "A sheaf of golden wheat from a ripe crop. Millers and bakers prize it.",
    icon_path: "/items/wheat.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
  },
  honey: {
    item_type_id: "honey",
    display_name: "Honey",
    description:
      "A pot of golden honey collected from a full bee hive. Eat it to mend your wounds quickly.",
    icon_path: "/items/honey.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: HONEY_HEAL_AMOUNT,
      heal_duration_seconds: HONEY_HEAL_DURATION_SECONDS,
    },
  },
  bee_hive: {
    item_type_id: "bee_hive",
    display_name: "Bee Hive",
    description:
      "A bee hive, bees and all, taken down from a tree. Place it near flowers and the bees fill it with honey faster.",
    icon_path: "/items/bee_hive.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BEE_HIVE" },
  },
};
