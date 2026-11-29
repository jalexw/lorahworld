import type { EquipmentSlotId, EquipmentState } from "@lorahworld/common/Equipment";
import { getWearableDefinition } from "@lorahworld/common/Equipment";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import { resolveDyeOnto } from "./inventory-dyeing";

/** What a click on an equipment slot asks the server for, if anything. */
export type TEquipmentMenuAction =
  | { kind: "equip"; inventory_slot: number }
  | { kind: "unequip"; equipment_slot: EquipmentSlotId }
  | { kind: "dye"; dye_slot: number; equipment_slot: EquipmentSlotId }
  | null;

/**
 * A click on an equipment slot of the inventory menu: with a wearable
 * picked up that goes in that slot, it is put on; with a dye picked up and
 * a garment that takes it worn there, the garment is dyed; with nothing picked and
 * something worn there, that is taken off; otherwise nothing. Pure, so it
 * can be tested without React.
 */
export function nextEquipmentMenuAction(
  picked: number | null,
  pickedItem: IInventoryItem | null,
  clicked: EquipmentSlotId,
  equipment: EquipmentState | undefined,
): TEquipmentMenuAction {
  if (picked !== null && pickedItem) {
    const dyeing = resolveDyeOnto(picked, pickedItem, { kind: "equipment", slot: clicked }, equipment?.[clicked]);
    if (dyeing === "keep") {
      return null;
    }
    if (dyeing) {
      return { kind: "dye", dye_slot: picked, equipment_slot: clicked };
    }
    const wearable = getWearableDefinition(pickedItem.item_type_id);
    if (wearable && wearable.slot === clicked) {
      return { kind: "equip", inventory_slot: picked };
    }
    return null;
  }
  if (equipment?.[clicked]) {
    return { kind: "unequip", equipment_slot: clicked };
  }
  return null;
}
