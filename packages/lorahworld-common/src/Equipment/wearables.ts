import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { ItemTypeDefinition } from "@/Inventory/ItemTypeDefinition";
import {
  getItemTypeDefinition,
  listItemTypeDefinitions,
} from "@/Inventory/item-type-registry";
import type { WearableDefinition } from "./WearableDefinition";
import type { EquipmentSlotId } from "./EquipmentSlotId";
import type { IWornItem } from "./EquipmentLoadout";
import type { IWearablePattern } from "./FabricPattern";

/** The wearable definition of an item type, or null for anything else. */
export function getWearableDefinition(
  item_type_id: ItemTypeId,
): WearableDefinition | null {
  return getItemTypeDefinition(item_type_id).wearable ?? null;
}

export function isWearableItemType(item_type_id: ItemTypeId): boolean {
  return getWearableDefinition(item_type_id) !== null;
}

/** Every wearable item type, optionally only those worn in one slot. */
export function listWearableItemTypes(
  slot?: EquipmentSlotId,
): readonly ItemTypeDefinition[] {
  return listItemTypeDefinitions().filter(
    (definition) =>
      definition.wearable !== undefined &&
      (slot === undefined || definition.wearable.slot === slot),
  );
}

/**
 * The colour a worn item is drawn in: its dye when the item takes one and
 * carries one, otherwise the wearable's default colour.
 */
export function getWornItemColor(worn: IWornItem): string {
  const wearable = getWearableDefinition(worn.item_type_id);
  if (!wearable) {
    throw new Error(`Item type '${worn.item_type_id}' is not wearable!`);
  }
  return wearable.tintable && worn.color ? worn.color : wearable.default_color;
}

/** The print on a worn item's cloth, or null for plain cloth (and anything unwearable). */
export function getWornItemPattern(worn: IWornItem): IWearablePattern | null {
  return getWearableDefinition(worn.item_type_id)?.pattern ?? null;
}
