// container-slot-moves.ts
//
// Putting a stack down on a chosen slot — what dragging one in the chest
// dialog does — rather than wherever it fits (`container-transfers.ts`):
// from a container slot into an inventory slot, the other way, or from one
// container slot to another. Like the inventory's own `moveInventoryItem`:
// into an empty slot the stack moves, onto a matching stack (the same type,
// dye and bound abilities) it tops it up and leaves the rest behind, and
// onto anything else — a full matching stack too — the two swap. Pure; a
// bad slot or an empty source changes nothing.

import type { IInventoryItem } from "./IInventoryItem";
import { getItemMaxStackSize } from "./inventory-slots";
import { haveSameInventoryItemAttributes } from "./item-attributes";
import type { ContainerSlots, IContainerTransferResult } from "./container-transfers";

interface IPlacedStack {
  /** What is left in the slot the stack came from. */
  source: IInventoryItem | null;
  /** What the slot it was put on holds now. */
  target: IInventoryItem;
}

function placeStack(source: IInventoryItem, target: IInventoryItem | null): IPlacedStack {
  if (!target) {
    return { source: null, target: source };
  }
  if (
    target.item_type_id === source.item_type_id &&
    haveSameInventoryItemAttributes(target, source)
  ) {
    const room: number = getItemMaxStackSize(source.item_type_id) - target.quantity;
    if (room > 0) {
      const moved: number = Math.min(room, source.quantity);
      return {
        source:
          source.quantity > moved ? { ...source, quantity: source.quantity - moved } : null,
        target: { ...target, quantity: target.quantity + moved },
      };
    }
  }
  return { source: target, target: source };
}

function isSlotOf(slots: readonly unknown[], index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < slots.length;
}

/** Put one list's stack on a slot of the other list. */
function placeAcross(
  from: readonly (IInventoryItem | null)[],
  to: readonly (IInventoryItem | null)[],
  from_slot: number,
  to_slot: number,
): { from: ContainerSlots; to: ContainerSlots; changed: boolean } {
  const source = isSlotOf(from, from_slot) ? (from[from_slot] ?? null) : null;
  if (!source || !isSlotOf(to, to_slot)) {
    return { from: [...from], to: [...to], changed: false };
  }
  const placed = placeStack(source, to[to_slot] ?? null);
  const nextFrom: ContainerSlots = [...from];
  const nextTo: ContainerSlots = [...to];
  nextFrom[from_slot] = placed.source;
  nextTo[to_slot] = placed.target;
  return { from: nextFrom, to: nextTo, changed: true };
}

/** Take a container slot's stack into a chosen inventory slot. */
export function takeFromContainerInto(
  container: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
  container_slot: number,
  inventory_slot: number,
): IContainerTransferResult {
  const moved = placeAcross(container, inventory, container_slot, inventory_slot);
  return { container: moved.from, inventory: moved.to, changed: moved.changed };
}

/** Store an inventory slot's stack in a chosen container slot. */
export function storeInContainerAt(
  container: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
  inventory_slot: number,
  container_slot: number,
): IContainerTransferResult {
  const moved = placeAcross(inventory, container, inventory_slot, container_slot);
  return { container: moved.to, inventory: moved.from, changed: moved.changed };
}

/** Move a stack from one container slot to another (the inventory is untouched). */
export function moveContainerItem(
  container: readonly (IInventoryItem | null)[],
  from_slot: number,
  to_slot: number,
): { container: ContainerSlots; changed: boolean } {
  const next: ContainerSlots = [...container];
  const source = isSlotOf(container, from_slot) ? (container[from_slot] ?? null) : null;
  if (!source || !isSlotOf(container, to_slot) || from_slot === to_slot) {
    return { container: next, changed: false };
  }
  const placed = placeStack(source, container[to_slot] ?? null);
  next[from_slot] = placed.source;
  next[to_slot] = placed.target;
  return { container: next, changed: true };
}
