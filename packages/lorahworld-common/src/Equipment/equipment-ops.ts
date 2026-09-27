// equipment-ops.ts
//
// Pure operations moving gear between a player's inventory slots and their
// equipment slots. Every function returns new slots / equipment (never
// mutating its inputs) or null when the request cannot be carried out, so
// the server's resolution and the client's menu reason about equipping the
// same way.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { InventorySlots } from "@/Inventory/inventory-slots";
import { isValidInventorySlotIndex } from "@/Inventory/InventoryCapacity";
import type { EquipmentSlotId } from "./EquipmentSlotId";
import type { EquipmentState } from "./EquipmentState";
import { getWearableDefinition } from "./wearables";

export interface IEquipmentChange {
  slots: InventorySlots;
  equipment: EquipmentState;
}

/**
 * Wear the item in an inventory slot. A wearable stack of one leaves the
 * inventory for its wearable's equipment slot; a stack of several leaves
 * one behind... except that wearables never stack, so a stack is always
 * one. Whatever was worn there before takes the vacated inventory slot
 * (a swap), so nothing is lost. Null when the slot is empty or holds
 * something that cannot be worn.
 */
export function equipFromInventorySlot(
  slots: readonly (IInventoryItem | null)[],
  equipment: EquipmentState,
  inventory_slot: number,
): IEquipmentChange | null {
  if (!isValidInventorySlotIndex(inventory_slot)) {
    return null;
  }
  const item: IInventoryItem | null = slots[inventory_slot] ?? null;
  if (!item) {
    return null;
  }
  const wearable = getWearableDefinition(item.item_type_id);
  if (!wearable) {
    return null;
  }
  const nextSlots: InventorySlots = [...slots];
  const previouslyWorn: IInventoryItem | null = equipment[wearable.slot];
  nextSlots[inventory_slot] = previouslyWorn;
  return {
    slots: nextSlots,
    equipment: { ...equipment, [wearable.slot]: item },
  };
}

/**
 * Take a worn item off into the inventory: into `to_slot` when given and
 * empty, otherwise the first empty slot (hotbar first). Null when nothing
 * is worn there or there is no room — the item stays on rather than being
 * lost.
 */
export function unequipToInventory(
  slots: readonly (IInventoryItem | null)[],
  equipment: EquipmentState,
  equipment_slot: EquipmentSlotId,
  to_slot?: number,
): IEquipmentChange | null {
  const worn: IInventoryItem | null = equipment[equipment_slot];
  if (!worn) {
    return null;
  }
  let target: number = -1;
  if (to_slot !== undefined) {
    if (!isValidInventorySlotIndex(to_slot) || slots[to_slot]) {
      return null;
    }
    target = to_slot;
  } else {
    target = slots.findIndex((slot) => slot === null);
    if (target < 0) {
      return null;
    }
  }
  const nextSlots: InventorySlots = [...slots];
  nextSlots[target] = worn;
  return {
    slots: nextSlots,
    equipment: { ...equipment, [equipment_slot]: null },
  };
}
