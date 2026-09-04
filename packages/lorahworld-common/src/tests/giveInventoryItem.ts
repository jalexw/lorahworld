import type { ILorahworldServerGameState } from "@/GameState/game-state-schema";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";

/**
 * Test helper: put a stack straight into a joined player's inventory slot
 * (players join with empty pockets, so tests that place blocks stock up first).
 */
export function giveInventoryItem(
  state: ILorahworldServerGameState,
  uid: string,
  item_type_id: ItemTypeId,
  quantity: number = 1,
  slot: number = 0,
): void {
  const inventory = state.player_inventories[uid] ?? {
    slots: createEmptyInventorySlots(),
  };
  inventory.slots = [...inventory.slots];
  inventory.slots[slot] = createInventoryItem(item_type_id, Date.now(), quantity);
  state.player_inventories[uid] = inventory;
}

export default giveInventoryItem;
