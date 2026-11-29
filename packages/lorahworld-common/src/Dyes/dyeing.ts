// dyeing.ts
//
// Laying a dye on cloth: one pouch of dye colours one garment that takes a
// dye (a wearable whose `tintable` is set — the knit cap, the shirts and
// trousers, the tunics and robes, the plain skirts…), whether it is carried
// in the inventory or worn. A printed piece, armour, anything that is not
// a garment — and a garment already that colour — is left alone and the
// dye kept. Pure: the server's `dyeItem` (`GameState/simulation/apply-dye-item.ts`)
// and the inventory menu's check share it.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import { isValidInventorySlotIndex } from "@/Inventory/InventoryCapacity";
import { getWearableDefinition } from "@/Equipment/wearables";
import type { EquipmentState } from "@/Equipment/EquipmentState";
import type { EquipmentSlotId } from "@/Equipment/EquipmentSlotId";
import type { IDyeDefinition } from "./DyeDefinition";
import { findDyeForItemType } from "./dye-registry";

/** What a dye is laid on: a stack in the inventory, or a worn piece. */
export type TDyeTarget =
  | { readonly kind: "inventory"; readonly slot: number }
  | { readonly kind: "equipment"; readonly slot: EquipmentSlotId };

/** Whether an item takes a dye at all (a garment whose wearable is tintable). */
export function isDyeableItem(item: Pick<IInventoryItem, "item_type_id">): boolean {
  return getWearableDefinition(item.item_type_id)?.tintable === true;
}

/** The colour a dyeable item shows now: its dye, or its wearable's default. */
export function currentDyeColor(item: Pick<IInventoryItem, "item_type_id" | "color">): string | null {
  const wearable = getWearableDefinition(item.item_type_id);
  if (!wearable || !wearable.tintable) {
    return null;
  }
  return item.color ?? wearable.default_color;
}

/**
 * Whether laying `dye` on `item` would change anything: the item takes a
 * dye and is not that colour already.
 */
export function canDyeItem(
  item: Pick<IInventoryItem, "item_type_id" | "color"> | null | undefined,
  dye: IDyeDefinition,
): boolean {
  if (!item) {
    return false;
  }
  const color: string | null = currentDyeColor(item);
  return color !== null && color.toLowerCase() !== dye.color.toLowerCase();
}

/** The item dyed: the same stack, in the dye's colour. */
export function dyedItem(item: IInventoryItem, dye: IDyeDefinition): IInventoryItem {
  return { ...item, color: dye.color };
}

export interface IDyeItemResult {
  slots: (IInventoryItem | null)[];
  equipment: EquipmentState;
  /** The dye that was laid. */
  dye: IDyeDefinition;
}

/**
 * Lay one of the dye in `dye_slot` on the target: the dye stack loses one,
 * the target takes its colour. Null — nothing changes — when the slot holds
 * no dye, the target is missing, takes no dye or is that colour already,
 * or the dye would be laid on itself.
 */
export function applyDye(
  slots: readonly (IInventoryItem | null)[],
  equipment: EquipmentState,
  dye_slot: number,
  target: TDyeTarget,
): IDyeItemResult | null {
  if (!isValidInventorySlotIndex(dye_slot)) {
    return null;
  }
  const dyeStack = slots[dye_slot] ?? null;
  const dye = dyeStack ? findDyeForItemType(dyeStack.item_type_id) : null;
  if (!dye) {
    return null;
  }
  if (target.kind === "inventory") {
    if (!isValidInventorySlotIndex(target.slot) || target.slot === dye_slot) {
      return null;
    }
    const item = slots[target.slot] ?? null;
    if (!item || !canDyeItem(item, dye)) {
      return null;
    }
    const taken = removeFromInventorySlot(slots, dye_slot, 1);
    const next = [...taken.slots];
    next[target.slot] = dyedItem(item, dye);
    return { slots: next, equipment: { ...equipment }, dye };
  }
  const worn = equipment[target.slot] ?? null;
  if (!worn || !canDyeItem(worn, dye)) {
    return null;
  }
  const taken = removeFromInventorySlot(slots, dye_slot, 1);
  return {
    slots: [...taken.slots],
    equipment: { ...equipment, [target.slot]: dyedItem(worn, dye) },
    dye,
  };
}
