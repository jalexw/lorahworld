import {
  getWearableDefinition,
  isEquipmentSlotId,
  type EquipmentSlotId,
  type EquipmentState,
} from "@lorahworld/common/Equipment";
import {
  isValidInventorySlotIndex,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";

/**
 * Drag and drop in the inventory menu, beside click-to-move: press on a
 * stack (or a worn item), drag it past `INVENTORY_DRAG_THRESHOLD_PX` and let
 * go over another slot. A press that never moves that far stays a click.
 * Pure, so it can be unit tested without React or a DOM.
 */
export type TInventoryDragEndpoint =
  | { kind: "inventory"; slot: number }
  | { kind: "equipment"; slot: EquipmentSlotId };

/** What letting go of a drag asks the server for, if anything. */
export type TInventoryDropAction =
  | { kind: "move"; from_slot: number; to_slot: number }
  | { kind: "equip"; inventory_slot: number }
  | { kind: "unequip"; equipment_slot: EquipmentSlotId; to_slot: number }
  | null;

/** How far (in CSS pixels) a press travels before it becomes a drag. */
export const INVENTORY_DRAG_THRESHOLD_PX = 5;

export interface IPoint {
  x: number;
  y: number;
}

export function hasPassedDragThreshold(start: IPoint, current: IPoint): boolean {
  return (
    Math.hypot(current.x - start.x, current.y - start.y) >=
    INVENTORY_DRAG_THRESHOLD_PX
  );
}

/**
 * The slot an element's data attributes name — `data-inventory-slot="12"`
 * or `data-equipment-slot="torso"` (read through `dataset`) — or null.
 */
export function parseInventoryDragEndpoint(dataset: {
  inventorySlot?: string;
  equipmentSlot?: string;
}): TInventoryDragEndpoint | null {
  if (dataset.inventorySlot !== undefined) {
    const slot = /^\d+$/.test(dataset.inventorySlot)
      ? Number(dataset.inventorySlot)
      : Number.NaN;
    return isValidInventorySlotIndex(slot) ? { kind: "inventory", slot } : null;
  }
  if (isEquipmentSlotId(dataset.equipmentSlot)) {
    return { kind: "equipment", slot: dataset.equipmentSlot };
  }
  return null;
}

export function isSameInventoryDragEndpoint(
  a: TInventoryDragEndpoint | null,
  b: TInventoryDragEndpoint | null,
): boolean {
  return a === b || (a !== null && b !== null && a.kind === b.kind && a.slot === b.slot);
}

/** The item a drag endpoint holds: an inventory stack or a worn item. */
export function getInventoryDragEndpointItem(
  endpoint: TInventoryDragEndpoint,
  slots: readonly (IInventoryItem | null)[],
  equipment: EquipmentState | undefined,
): IInventoryItem | null {
  return endpoint.kind === "inventory"
    ? (slots[endpoint.slot] ?? null)
    : (equipment?.[endpoint.slot] ?? null);
}

function wearableSlotOf(item: IInventoryItem | null): EquipmentSlotId | null {
  return item ? (getWearableDefinition(item.item_type_id)?.slot ?? null) : null;
}

/**
 * What dropping `source` on `target` does: a stack dropped on another
 * inventory slot moves there (merging onto a matching stack, swapping with
 * anything else — the server's `moveInventoryItem`); a wearable dropped on
 * its equipment slot is put on; a worn item dropped on an empty inventory
 * slot is taken off into it, and on a wearable for the same slot is swapped
 * for it (equipping that one puts the worn item where it lay). Anything
 * else — an empty source, the slot it came from, a wrong slot — is nothing.
 */
export function resolveInventoryDrop(
  source: TInventoryDragEndpoint,
  target: TInventoryDragEndpoint | null,
  slots: readonly (IInventoryItem | null)[],
  equipment: EquipmentState | undefined,
): TInventoryDropAction {
  const item = getInventoryDragEndpointItem(source, slots, equipment);
  if (!item || !target || isSameInventoryDragEndpoint(source, target)) {
    return null;
  }
  if (source.kind === "inventory") {
    if (target.kind === "inventory") {
      return { kind: "move", from_slot: source.slot, to_slot: target.slot };
    }
    return wearableSlotOf(item) === target.slot
      ? { kind: "equip", inventory_slot: source.slot }
      : null;
  }
  if (target.kind === "equipment") {
    return null; // a worn item only fits its own slot
  }
  const occupant = slots[target.slot] ?? null;
  if (!occupant) {
    return { kind: "unequip", equipment_slot: source.slot, to_slot: target.slot };
  }
  return wearableSlotOf(occupant) === source.slot
    ? { kind: "equip", inventory_slot: target.slot }
    : null;
}
