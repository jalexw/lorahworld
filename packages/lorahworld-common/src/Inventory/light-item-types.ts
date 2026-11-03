// light-item-types.ts
//
// Items that light the dark while held (`held_light`, see `held-light.ts`):
// the torch and the lantern. The torch does nothing on use — left click
// still mines with the free hand's strength — so it is carried for its
// light alone; goblins carry a few on their night raids, and an abandoned
// castle's storeroom keeps a stack. The lantern (a torch behind glass, made
// at a workbench) is a cottage block too: right click sets it down, where
// it keeps glowing (`LANTERN` in `@/Blocks/cottage-block-types.ts`). Their
// icons are pixel-art recipes in the client's
// `game/world/textures/light-sprites.ts`, rendered by
// `scripts/render-item-icons.ts`.

import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { LANTERN_LIGHT, TORCH_LIGHT } from "./held-light";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const LIGHT_ITEM_TYPE_IDS = ["torch", "lantern"] as const satisfies readonly ItemTypeId[];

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
  lantern: {
    item_type_id: "lantern",
    display_name: "Lantern",
    description:
      "A torch set safe behind glass in a little iron frame. Hang it by the door and its golden glow lights the night; carry it and it lights your way, steady as a hearth.",
    icon_path: "/items/lantern.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "LANTERN" },
    held_light: LANTERN_LIGHT,
  },
};
