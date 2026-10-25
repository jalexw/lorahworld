// bird-item-types.ts
//
// The birds' items: the bird's nest, taken down from a tree's crown (see
// `Blocks/bird-nest-block-types.ts`) and placed wherever its finder likes —
// songbirds come home to the nests near them at dusk. Its icon is a
// pixel-art recipe in the client's `game/world/textures/nest-sprites.ts`,
// rendered by `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const BIRD_ITEM_TYPE_IDS = ["bird_nest"] as const satisfies readonly ItemTypeId[];

export type BirdItemTypeId = (typeof BIRD_ITEM_TYPE_IDS)[number];

export const BIRD_ITEM_TYPES: Record<BirdItemTypeId, ItemTypeDefinition> = {
  bird_nest: {
    item_type_id: "bird_nest",
    display_name: "Bird's Nest",
    description:
      "A bowl of woven twigs and moss, taken down from a tree. Set it in a tree of your own (or anywhere you like) and songbirds will come home to it at dusk.",
    icon_path: "/items/bird_nest.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BIRD_NEST" },
  },
};
