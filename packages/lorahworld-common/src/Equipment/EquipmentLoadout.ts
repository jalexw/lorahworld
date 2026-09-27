import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { EquipmentSlotId } from "./EquipmentSlotId";
import { equipmentSlotIds } from "./EquipmentSlotId";

/**
 * The least a worn piece needs to be drawn: which item type it is and, for
 * a tintable one, its dye. A player's `EquipmentState` items are a superset
 * of this (they are real item stacks with ids), and a mob's fixed outfit is
 * written directly as one of these, so the client's rig draws both through
 * the same loadout.
 */
export interface IWornItem {
  readonly item_type_id: ItemTypeId;
  readonly color?: string;
}

/** What is worn in every slot (null = bare). */
export type EquipmentLoadout = Readonly<Record<EquipmentSlotId, IWornItem | null>>;

export function createEmptyEquipmentLoadout(): EquipmentLoadout {
  return Object.fromEntries(
    equipmentSlotIds.map((slot) => [slot, null]),
  ) as Record<EquipmentSlotId, IWornItem | null>;
}
