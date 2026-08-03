import type { IInventoryItem } from "./IInventoryItem";
import type { ItemTypeId } from "./ItemTypeId";

/** Mint a new item instance of the given type. */
export function createInventoryItem(
  item_type_id: ItemTypeId,
  created_at: number = Date.now(),
): IInventoryItem {
  return {
    type: "item",
    item_id: crypto.randomUUID(),
    created_at,
    item_type_id,
  };
}
