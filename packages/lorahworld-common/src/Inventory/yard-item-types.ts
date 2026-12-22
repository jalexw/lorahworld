// yard-item-types.ts
//
// The items that place the yard blocks (see `@/Blocks/yard-block-types.ts`):
// the hedge, the crate and the woodpile. All three can be made
// (`@/Crafting/recipes/yard-recipes.ts`). Their icons are the blocks' own
// faces, from the client's `game/world/textures/yard-face-textures.ts`,
// rendered by `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const YARD_ITEM_TYPE_IDS = [
  "hedge",
  "crate",
  "woodpile",
] as const satisfies readonly ItemTypeId[];

export type YardItemTypeId = (typeof YARD_ITEM_TYPE_IDS)[number];

export const YARD_ITEM_TYPES: Record<YardItemTypeId, ItemTypeDefinition> = {
  hedge: {
    item_type_id: "hedge",
    display_name: "Hedge",
    description:
      "A square of clipped garden hedge, roots and all. Set a row of them round a yard and nothing wanders through.",
    icon_path: "/items/hedge.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "HEDGE" },
  },
  crate: {
    item_type_id: "crate",
    display_name: "Crate",
    description:
      "A packing crate, nailed shut. Decoration for a market, a shop's back door or a quay; a barrel or a chest is what holds things.",
    icon_path: "/items/crate.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CRATE" },
  },
  woodpile: {
    item_type_id: "woodpile",
    display_name: "Woodpile",
    description:
      "An armful of split firewood, stacked with its cut ends facing you. Stand it against a wall, or split it into sticks.",
    icon_path: "/items/woodpile.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "WOODPILE" },
  },
};
