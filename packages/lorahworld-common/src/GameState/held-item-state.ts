// held-item-state.ts
//
// What each player holds in their hand, as the world knows it: the hotbar
// slot they last said they hold (`selectHeldItem`) and the item type that
// slot held when it was last announced (`playerHeldItemUpdated`). The item
// is always read out of the server's own copy of the inventory, so a player
// can only ever be seen holding what they really carry. In the game state
// as `player_held_items` (optional: a state from before held items were
// shared simply has none yet). Not persisted — the client says again which
// slot it holds whenever it joins a world.

import type { z as zod } from "zod";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";
import { itemTypeIds } from "@/Inventory/ItemTypeId";

export function createHeldItemStateSchema(z: typeof zod) {
  return z
    .object({
      hotbar_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      item_type_id: z.enum(itemTypeIds).nullable(),
    })
    .required({ hotbar_slot: true, item_type_id: true })
    .strict();
}

export type HeldItemState = zod.infer<ReturnType<typeof createHeldItemStateSchema>>;
