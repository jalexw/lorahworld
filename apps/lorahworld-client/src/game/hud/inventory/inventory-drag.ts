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
import { resolveDyeOnto, type IInventoryDyeAction } from "./inventory-dyeing";

/**
 * Drag and drop in the inventory menu (and the chest dialog), beside
 * click-to-move: press on a stack (or a worn item), drag it past
 * `INVENTORY_DRAG_THRESHOLD_PX` and let go over another slot. A press that
 * never moves that far stays a click. Pure, so it can be unit tested
 * without React or a DOM. The chest dialog's own drops are resolved in
 * `chests/chest-dialog-drop.ts`.
 */
export type TInventoryDragEndpoint =
  | { kind: "inventory"; slot: number }
  | { kind: "equipment"; slot: EquipmentSlotId }
  | { kind: "chest"; slot: number };

/** What letting go of a drag asks the server for, if anything. */
export type TInventoryDropAction =
  | { kind: "move"; from_slot: number; to_slot: number }
  | { kind: "equip"; inventory_slot: number }
  | { kind: "unequip"; equipment_slot: EquipmentSlotId; to_slot: number }
  | IInventoryDyeAction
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

function parseSlotIndex(value: string): number {
  return /^\d+$/.test(value) ? Number(value) : Number.NaN;
}

/**
 * The slot an element's data attributes name — `data-inventory-slot="12"`,
 * `data-equipment-slot="torso"` or `data-chest-slot="3"` (read through
 * `dataset`) — or null. A chest slot past the chest's last is left for the
 * chest dialog to refuse, since chests differ in size.
 */
export function parseInventoryDragEndpoint(dataset: {
  inventorySlot?: string;
  equipmentSlot?: string;
  chestSlot?: string;
}): TInventoryDragEndpoint | null {
  if (dataset.inventorySlot !== undefined) {
    const slot = parseSlotIndex(dataset.inventorySlot);
    return isValidInventorySlotIndex(slot) ? { kind: "inventory", slot } : null;
  }
  if (isEquipmentSlotId(dataset.equipmentSlot)) {
    return { kind: "equipment", slot: dataset.equipmentSlot };
  }
  if (dataset.chestSlot !== undefined) {
    const slot = parseSlotIndex(dataset.chestSlot);
    return Number.isSafeInteger(slot) ? { kind: "chest", slot } : null;
  }
  return null;
}

export function isSameInventoryDragEndpoint(
  a: TInventoryDragEndpoint | null,
  b: TInventoryDragEndpoint | null,
): boolean {
  return a === b || (a !== null && b !== null && a.kind === b.kind && a.slot === b.slot);
}

/** The item a drag endpoint holds: an inventory stack, a worn item or a chest's stack. */
export function getInventoryDragEndpointItem(
  endpoint: TInventoryDragEndpoint,
  slots: readonly (IInventoryItem | null)[],
  equipment: EquipmentState | undefined,
  chest: readonly (IInventoryItem | null)[] = [],
): IInventoryItem | null {
  switch (endpoint.kind) {
    case "inventory":
      return slots[endpoint.slot] ?? null;
    case "equipment":
      return equipment?.[endpoint.slot] ?? null;
    case "chest":
      return chest[endpoint.slot] ?? null;
  }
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
 * for it (equipping that one puts the worn item where it lay). A dye
 * dropped on a garment that takes it — carried or worn — dyes it instead
 * (nothing, for one already that colour). Anything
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
  if (source.kind === "chest" || target.kind === "chest") {
    return null; // the inventory menu shows no chest
  }
  if (source.kind === "inventory") {
    const dyeing = resolveDyeOnto(
      source.slot,
      item,
      target,
      getInventoryDragEndpointItem(target, slots, equipment),
    );
    if (dyeing !== null) {
      return dyeing === "keep" ? null : dyeing;
    }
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
