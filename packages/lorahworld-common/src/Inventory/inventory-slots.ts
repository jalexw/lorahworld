// inventory-slots.ts
//
// Pure operations on an inventory's slot list. Every function returns a new
// slot array (and never mutates its input), so the server game state builder
// and the client's inventory menu preview reason about stacks the same way.

import type { IInventoryItem } from "./IInventoryItem";
import type { ItemTypeId } from "./ItemTypeId";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
  isValidInventorySlotIndex,
} from "./InventoryCapacity";
import { getItemTypeDefinition } from "./item-type-registry";
import { createInventoryItem } from "./createInventoryItem";
import {
  getInventoryItemAttributes,
  haveSameInventoryItemAttributes,
  type InventoryItemAttributes,
} from "./item-attributes";

export type InventorySlots = (IInventoryItem | null)[];

export function createEmptyInventorySlots(): InventorySlots {
  return new Array<IInventoryItem | null>(INVENTORY_CAPACITY).fill(null);
}

export function getItemMaxStackSize(item_type_id: ItemTypeId): number {
  return getItemTypeDefinition(item_type_id).max_stack_size;
}

export interface IAddToInventoryResult {
  slots: InventorySlots;
  /** How many items did not fit (0 when everything was stored). */
  remaining: number;
  /** Whether any slot changed. */
  changed: boolean;
}

/**
 * Store `quantity` items of a type, Minecraft-style: existing stacks of the
 * same type are topped up first (hotbar before backpack, so a mined block
 * lands next to the ones already in hand), then empty slots are filled with
 * fresh stacks. Items that fit nowhere are reported as `remaining` so the
 * caller can leave them on the ground. Items with `attributes` (a dye, a
 * weapon's bound abilities — a picked-up stack keeps what it had) only top
 * up stacks with the same attributes, and fresh stacks carry them.
 */
export function addItemToInventory(
  slots: readonly (IInventoryItem | null)[],
  item_type_id: ItemTypeId,
  quantity: number,
  created_at: number = Date.now(),
  attributes: InventoryItemAttributes = {},
): IAddToInventoryResult {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new TypeError("Expected a non-negative integer item quantity!");
  }
  const next: InventorySlots = [...slots];
  const maxStack: number = getItemMaxStackSize(item_type_id);
  let remaining: number = quantity;
  let changed: boolean = false;

  // Top up existing stacks first
  for (let index = 0; index < next.length && remaining > 0; index++) {
    const existing = next[index];
    if (
      !existing ||
      existing.item_type_id !== item_type_id ||
      !haveSameInventoryItemAttributes(existing, attributes)
    ) {
      continue;
    }
    const room: number = maxStack - existing.quantity;
    if (room <= 0) {
      continue;
    }
    const added: number = Math.min(room, remaining);
    next[index] = { ...existing, quantity: existing.quantity + added };
    remaining -= added;
    changed = true;
  }

  // Then open fresh stacks in empty slots
  for (let index = 0; index < next.length && remaining > 0; index++) {
    if (next[index] !== null) {
      continue;
    }
    const added: number = Math.min(maxStack, remaining);
    next[index] = {
      ...createInventoryItem(item_type_id, created_at, added),
      ...getInventoryItemAttributes(attributes),
    };
    remaining -= added;
    changed = true;
  }

  return { slots: next, remaining, changed };
}

/**
 * Move the stack in `from` to `to`: into an empty slot it just moves, onto a
 * stack of the same type (and the same dye / bound abilities) it merges
 * (any overflow stays behind), onto anything else the two swap. Returns the same array (unchanged) when the
 * move is a no-op or either index is invalid.
 */
export function moveInventoryItem(
  slots: readonly (IInventoryItem | null)[],
  from: number,
  to: number,
): InventorySlots {
  const unchanged: InventorySlots = [...slots];
  if (
    !isValidInventorySlotIndex(from) ||
    !isValidInventorySlotIndex(to) ||
    from === to
  ) {
    return unchanged;
  }
  const source = slots[from] ?? null;
  if (!source) {
    return unchanged;
  }
  const target = slots[to] ?? null;
  const next: InventorySlots = [...slots];
  if (
    target &&
    target.item_type_id === source.item_type_id &&
    haveSameInventoryItemAttributes(target, source)
  ) {
    const maxStack: number = getItemMaxStackSize(source.item_type_id);
    const room: number = maxStack - target.quantity;
    if (room <= 0) {
      // Both stacks are full: swap them like unrelated items
      next[from] = target;
      next[to] = source;
      return next;
    }
    const moved: number = Math.min(room, source.quantity);
    next[to] = { ...target, quantity: target.quantity + moved };
    next[from] =
      source.quantity - moved > 0
        ? { ...source, quantity: source.quantity - moved }
        : null;
    return next;
  }
  next[from] = target;
  next[to] = source;
  return next;
}

export interface IRemoveFromInventorySlotResult {
  slots: InventorySlots;
  /** The stack taken out of the slot (null when the slot was empty). */
  removed: IInventoryItem | null;
}

/**
 * Take up to `quantity` items out of a slot (the whole stack when omitted).
 * The removed portion comes back as its own stack, keeping the slot's item
 * id when the slot is emptied and minting a new one for a partial take.
 */
export function removeFromInventorySlot(
  slots: readonly (IInventoryItem | null)[],
  index: number,
  quantity?: number,
): IRemoveFromInventorySlotResult {
  const next: InventorySlots = [...slots];
  if (!isValidInventorySlotIndex(index)) {
    return { slots: next, removed: null };
  }
  const existing = next[index] ?? null;
  if (!existing) {
    return { slots: next, removed: null };
  }
  const take: number = Math.min(existing.quantity, quantity ?? existing.quantity);
  if (!Number.isInteger(take) || take < 1) {
    return { slots: next, removed: null };
  }
  if (take >= existing.quantity) {
    next[index] = null;
    return { slots: next, removed: existing };
  }
  next[index] = { ...existing, quantity: existing.quantity - take };
  return {
    slots: next,
    removed: {
      ...createInventoryItem(existing.item_type_id, existing.created_at, take),
      ...getInventoryItemAttributes(existing),
    },
  };
}

/** Total number of items of a type across every stack. */
export function countItemsOfType(
  slots: readonly (IInventoryItem | null)[],
  item_type_id: ItemTypeId,
): number {
  let total: number = 0;
  for (const slot of slots) {
    if (slot && slot.item_type_id === item_type_id) {
      total += slot.quantity;
    }
  }
  return total;
}

/** The hotbar: the first {@link HOTBAR_SLOT_COUNT} slots. */
export function hotbarSlots(
  slots: readonly (IInventoryItem | null)[],
): InventorySlots {
  return slots.slice(0, HOTBAR_SLOT_COUNT);
}

/** The backpack rows shown in the inventory menu (everything after the hotbar). */
export function backpackSlots(
  slots: readonly (IInventoryItem | null)[],
): InventorySlots {
  return slots.slice(HOTBAR_SLOT_COUNT);
}
