// top-up-items.ts
//
// Handing a player items the way the tutorial's steps and the NPCs do:
// topped up — of each item, only as many as they do not already carry, so
// one who comes back for more (or talks to someone twice) is not handed a
// second lot.

import type { ILorahworldServerGameState } from "../game-state-schema";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { addItemToInventory, countItemsOfType } from "@/Inventory/inventory-slots";

export interface IToppedUpItem {
  readonly item_type_id: ItemTypeId;
  readonly quantity: number;
}

/** Top a player's pockets up to these items. Returns whether anything was given. */
export function topUpPlayerItems(
  state: Pick<ILorahworldServerGameState, "player_inventories">,
  uid: string,
  items: readonly IToppedUpItem[],
  now: number = Date.now(),
): boolean {
  const inventory = state.player_inventories[uid];
  if (!inventory) {
    return false;
  }
  let given = false;
  for (const { item_type_id, quantity } of items) {
    const missing: number = quantity - countItemsOfType(inventory.slots, item_type_id);
    if (missing <= 0) {
      continue;
    }
    const added = addItemToInventory(inventory.slots, item_type_id, missing, now);
    if (added.changed) {
      inventory.slots = added.slots;
      given = true;
    }
  }
  return given;
}
