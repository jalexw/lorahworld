/**
 * How many slots the hotbar shows (and the number keys 1-9, 0 equip). The
 * hotbar is the first {@link HOTBAR_SLOT_COUNT} slots of the inventory, so
 * slot indices are shared between the two: hotbar slot 3 *is* inventory
 * slot 3.
 */
export const HOTBAR_SLOT_COUNT = 10;

/** Slots per row in the inventory menu (the hotbar is one row). */
export const INVENTORY_ROW_LENGTH = HOTBAR_SLOT_COUNT;

/**
 * How many slots an inventory holds in total: the hotbar row plus the
 * backpack rows opened with the inventory menu.
 */
export const INVENTORY_CAPACITY = HOTBAR_SLOT_COUNT + 3 * INVENTORY_ROW_LENGTH;

export function isValidInventorySlotIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < INVENTORY_CAPACITY;
}

export function isHotbarSlotIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < HOTBAR_SLOT_COUNT;
}
