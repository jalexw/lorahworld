// crafting-item-types.ts
//
// The crafting kit (see `@/Crafting`): the workbench and the alchemy table
// — block items placing the two crafting stations — and the glass flask
// every potion is brewed in, blown from sand over a campfire. Their icons
// are pixel-art recipes in the client's
// `game/world/textures/crafting-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const CRAFTING_ITEM_TYPE_IDS = [
  "workbench",
  "alchemy_table",
  "glass_flask",
] as const satisfies readonly ItemTypeId[];

export type CraftingItemTypeId = (typeof CRAFTING_ITEM_TYPE_IDS)[number];

export const CRAFTING_ITEM_TYPES: Record<CraftingItemTypeId, ItemTypeDefinition> = {
  workbench: {
    item_type_id: "workbench",
    display_name: "Workbench",
    description:
      "A stout oak workbench, its tools laid out on the top. Place it and right click it to craft tools, chests and dressed stone. Made by hand from logs.",
    icon_path: "/items/workbench.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "WORKBENCH" },
  },
  alchemy_table: {
    item_type_id: "alchemy_table",
    display_name: "Alchemy Table",
    description:
      "A table crowded with flasks, a mortar and a bubbling alembic. Place it and right click it to brew potions from flowers, honey and stranger things.",
    icon_path: "/items/alchemy_table.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "ALCHEMY_TABLE" },
  },
  glass_flask: {
    item_type_id: "glass_flask",
    display_name: "Glass Flask",
    description:
      "An empty flask of clear glass, blown from sand over a campfire. Every potion is brewed in one.",
    icon_path: "/items/glass_flask.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
  },
};
