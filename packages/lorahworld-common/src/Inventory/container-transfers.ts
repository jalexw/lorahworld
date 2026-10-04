// container-transfers.ts
//
// Moving stacks between a container's slots (a chest's `contents`) and a
// player's inventory. Pure, like `inventory-slots.ts`: every function takes
// the two slot lists and returns new ones, so the server's chest step and
// any client preview reason about it the same way. A stack keeps its dye
// and bound abilities on the way in and out, and tops up matching stacks
// before it opens a fresh slot (the inventory's hotbar first); whatever
// does not fit stays where it was.

import type { IInventoryItem } from "./IInventoryItem";
import { addItemToInventory } from "./inventory-slots";
import { getInventoryItemAttributes } from "./item-attributes";

export type ContainerSlots = (IInventoryItem | null)[];

export interface IContainerTransferResult {
  container: ContainerSlots;
  inventory: ContainerSlots;
  /** Whether anything moved. */
  changed: boolean;
}

/**
 * Move as much of one slot's stack as fits into the other slot list; the
 * rest stays behind in the slot it came from.
 */
function transferSlot(
  from: readonly (IInventoryItem | null)[],
  to: readonly (IInventoryItem | null)[],
  index: number,
  now: number,
): { from: ContainerSlots; to: ContainerSlots; changed: boolean } {
  const source: IInventoryItem | null = from[index] ?? null;
  if (!Number.isInteger(index) || index < 0 || index >= from.length || !source) {
    return { from: [...from], to: [...to], changed: false };
  }
  const added = addItemToInventory(
    to,
    source.item_type_id,
    source.quantity,
    now,
    getInventoryItemAttributes(source),
  );
  if (!added.changed) {
    return { from: [...from], to: [...to], changed: false };
  }
  const next: ContainerSlots = [...from];
  next[index] = added.remaining > 0 ? { ...source, quantity: added.remaining } : null;
  return { from: next, to: added.slots, changed: true };
}

/** Take a container slot's stack into the inventory (as much as fits). */
export function takeFromContainer(
  container: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
  container_slot: number,
  now: number = Date.now(),
): IContainerTransferResult {
  const moved = transferSlot(container, inventory, container_slot, now);
  return { container: moved.from, inventory: moved.to, changed: moved.changed };
}

/** Store an inventory slot's stack in the container (as much as fits). */
export function storeInContainer(
  container: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
  inventory_slot: number,
  now: number = Date.now(),
): IContainerTransferResult {
  const moved = transferSlot(inventory, container, inventory_slot, now);
  return { container: moved.to, inventory: moved.from, changed: moved.changed };
}

/** Take everything that fits out of the container, slot by slot. */
export function takeAllFromContainer(
  container: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
  now: number = Date.now(),
): IContainerTransferResult {
  let result: IContainerTransferResult = {
    container: [...container],
    inventory: [...inventory],
    changed: false,
  };
  for (let index = 0; index < container.length; index++) {
    const step = takeFromContainer(result.container, result.inventory, index, now);
    if (step.changed) {
      result = { ...step, changed: true };
    }
  }
  return result;
}
