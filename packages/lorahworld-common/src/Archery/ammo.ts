import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";

/**
 * The slot a shot takes its arrow from: the first in slot order (the
 * hotbar comes first) holding the ammo, or -1 when there is none. (Count
 * what an archer carries with `countItemsOfType` from `@/Inventory`.)
 */
export function findAmmoSlot(
  slots: readonly (IInventoryItem | null)[],
  ammo_item_type_id: ItemTypeId,
): number {
  return slots.findIndex(
    (item) => item !== null && item.item_type_id === ammo_item_type_id && item.quantity > 0,
  );
}
