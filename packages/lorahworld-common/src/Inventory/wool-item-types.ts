// wool-item-types.ts
//
// The shepherd's kit and what wool makes: `wool` — the fleece sheared from
// a sheep (right click one with `shears`; see `@/Combat/mob-fleece.ts`) or
// shed by one slain unshorn —, the shears themselves, and the `bed` —
// wool over an oak frame — that sets its sleeper's spawn point in the world
// (see `@/Blocks/bed-block-types.ts`). Wool also knits the knit cap and
// goes into the patchwork quilt and the woven rug
// (`@/Crafting/recipes/wool-recipes.ts`). Their icons are pixel-art
// recipes in the client's `game/world/textures/wool-sprites.ts`, rendered
// by `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import type { MiningSpeedTable } from "./block-breaking";
import { BULK_ITEM_MAX_STACK_SIZE, TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const WOOL_ITEM_TYPE_IDS = ["wool", "shears", "bed"] as const satisfies readonly ItemTypeId[];

export type WoolItemTypeId = (typeof WOOL_ITEM_TYPE_IDS)[number];

/**
 * How many times faster than a bare hand the shears clip foliage: leaves,
 * grass and vines snip away quickly.
 */
export const SHEARS_MINING_SPEED = {
  foliage: 3,
} as const satisfies MiningSpeedTable;

export const WOOL_ITEM_TYPES: Record<WoolItemTypeId, ItemTypeDefinition> = {
  wool: {
    item_type_id: "wool",
    display_name: "Wool",
    description:
      "A soft, springy tuft of fleece, sheared from a sheep. Knit into caps, stitched into quilts and rugs, and stuffed into beds.",
    icon_path: "/items/wool.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
  },
  shears: {
    item_type_id: "shears",
    display_name: "Shears",
    description:
      "Two sharpened stone blades on a bent-wood spring. Right click a woolly sheep to shear it — its fleece grows back in a few minutes — and they snip through leaves and grass quickly.",
    icon_path: "/items/shears.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "shear" },
    mining_speed: SHEARS_MINING_SPEED,
  },
  bed: {
    item_type_id: "bed",
    display_name: "Bed",
    description:
      "A snug oak bed with a woollen mattress, a plump pillow and a warm red blanket. Right click it to make it your spawn point in this world: when you fall, you wake beside it.",
    icon_path: "/items/bed.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BED" },
  },
};
