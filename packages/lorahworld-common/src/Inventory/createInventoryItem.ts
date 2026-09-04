import type { IInventoryItem } from "./IInventoryItem";
import type { ItemTypeId } from "./ItemTypeId";

/** Mint a new item stack of the given type (one item unless told otherwise). */
export function createInventoryItem(
  item_type_id: ItemTypeId,
  created_at: number = Date.now(),
  quantity: number = 1,
): IInventoryItem {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new TypeError("Expected an item stack quantity of at least one!");
  }
  return {
    type: "item",
    item_id: crypto.randomUUID(),
    created_at,
    item_type_id,
    quantity,
  };
}
