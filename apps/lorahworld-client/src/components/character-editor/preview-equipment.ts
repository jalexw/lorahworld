import {
  createStarterLoadout,
  equipmentSlotIds,
  getWearableDefinition,
  STARTER_OUTFIT_ITEM_TYPES,
  type EquipmentLoadout,
  type EquipmentSlotId,
  type TOutfitColoredAppearance,
} from "@lorahworld/common/Equipment";
import type { ItemTypeId } from "@lorahworld/common/Inventory";

/**
 * What the character editor's preview character wears in one slot: an item
 * type and, for a tintable one, its dye — or `null` for "the default dye",
 * which follows the appearance's default colour for that slot (so changing
 * the default shirt colour re-dyes the previewed shirt). `null` for the
 * whole slot is bare.
 */
export interface IPreviewWornItem {
  readonly item_type_id: ItemTypeId;
  readonly color: string | null;
}

export type PreviewEquipmentSelection = Readonly<
  Record<EquipmentSlotId, IPreviewWornItem | null>
>;

/** The preview's opening outfit: the starter clothes in the default dyes. */
export function createDefaultPreviewEquipmentSelection(): PreviewEquipmentSelection {
  return {
    head: null,
    torso: { item_type_id: STARTER_OUTFIT_ITEM_TYPES.torso, color: null },
    legs: { item_type_id: STARTER_OUTFIT_ITEM_TYPES.legs, color: null },
    feet: { item_type_id: STARTER_OUTFIT_ITEM_TYPES.feet, color: null },
  };
}

/**
 * The dye a previewed item falls back to: the appearance's default colour
 * for the slot's starter piece (the starter loadout is exactly those
 * defaults), or the wearable's own default for slots without one.
 */
export function getPreviewDefaultDye(
  appearance: TOutfitColoredAppearance,
  slot: EquipmentSlotId,
  item_type_id: ItemTypeId,
): string {
  const starter = createStarterLoadout(appearance)[slot];
  if (starter?.color !== undefined) {
    return starter.color;
  }
  return getWearableDefinition(item_type_id)?.default_color ?? "#ffffff";
}

/** Resolve the editor's selection into the loadout the rig is drawn with. */
export function resolvePreviewEquipment(
  appearance: TOutfitColoredAppearance,
  selection: PreviewEquipmentSelection,
): EquipmentLoadout {
  return Object.fromEntries(
    equipmentSlotIds.map((slot) => {
      const worn = selection[slot];
      if (!worn) {
        return [slot, null];
      }
      const wearable = getWearableDefinition(worn.item_type_id);
      if (!wearable || wearable.slot !== slot) {
        return [slot, null];
      }
      return [
        slot,
        {
          item_type_id: worn.item_type_id,
          color:
            worn.color ?? getPreviewDefaultDye(appearance, slot, worn.item_type_id),
        },
      ];
    }),
  ) as Record<EquipmentSlotId, EquipmentLoadout[EquipmentSlotId]>;
}
