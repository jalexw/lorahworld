// light-item-types.ts
//
// Items that light the dark while held (`held_light`, see `held-light.ts`):
// the torch. It does nothing on use — left click still mines with the free
// hand's strength — so it is carried for its light alone. Goblins carry a
// few on their night raids, and an abandoned castle's storeroom keeps a
// stack. Its icon is a pixel-art recipe in the client's
// `game/world/textures/light-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { TORCH_LIGHT } from "./held-light";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const LIGHT_ITEM_TYPE_IDS = ["torch"] as const satisfies readonly ItemTypeId[];

export type LightItemTypeId = (typeof LIGHT_ITEM_TYPE_IDS)[number];

export const LIGHT_ITEM_TYPES: Record<LightItemTypeId, ItemTypeDefinition> = {
  torch: {
    item_type_id: "torch",
    display_name: "Torch",
    description:
      "A stout stick wrapped in pitch-soaked cloth, burning bright. Hold it to light the dark round you — everyone near sees its glow. Goblins carry a few on their night raids, and an abandoned castle's storeroom keeps a stack.",
    icon_path: "/items/torch.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    held_light: TORCH_LIGHT,
  },
};
