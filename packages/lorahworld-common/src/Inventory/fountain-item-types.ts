// fountain-item-types.ts
//
// The item that places the water fountain (see
// `@/Blocks/fountain-block-types.ts`). Its icon is a pixel-art recipe in the
// client's `game/world/textures/fountain-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`; its recipe lives in
// `@/Crafting/recipes/village-recipes.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const FOUNTAIN_ITEM_TYPE_IDS = ["fountain"] as const satisfies readonly ItemTypeId[];

export type FountainItemTypeId = (typeof FOUNTAIN_ITEM_TYPE_IDS)[number];

export const FOUNTAIN_ITEM_TYPES: Record<FountainItemTypeId, ItemTypeDefinition> = {
  fountain: {
    item_type_id: "fountain",
    display_name: "Water Fountain",
    description:
      "A stone basin, a pedestal and a spout that never stops playing. Set it down in a square or a garden and listen to it murmur — the crops beside it drink from it too.",
    icon_path: "/items/fountain.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "FOUNTAIN" },
  },
};
