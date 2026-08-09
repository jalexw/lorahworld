"use client";

import type { ComponentType, ReactElement } from "react";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import TreeStickModel from "./TreeStickModel";
import FireStaffModel from "./FireStaffModel";

/**
 * Each item type registers its own React Three Fiber component here, so the
 * in-hand look of every item is fully customizable per item type.
 *
 * Convention for held-item models: the grip point (where the character's
 * hand wraps around the item) is at the origin, and the item's length runs
 * along the +Y axis. The hand socket in the character rig orients the item,
 * tilting it forward by the item type's angle (see {@link HeldItemGrip}).
 */
const HELD_ITEM_MODELS: Record<ItemTypeId, ComponentType> = {
  tree_stick: TreeStickModel,
  fire_staff: FireStaffModel,
};

export interface HeldItemModelProps {
  item_type_id: ItemTypeId;
}

/** Renders the 3D model for whichever item type a character is holding. */
export default function HeldItemModel({
  item_type_id,
}: HeldItemModelProps): ReactElement | null {
  const ItemModel: ComponentType | undefined = HELD_ITEM_MODELS[item_type_id];
  if (!ItemModel) {
    return null;
  }
  return <ItemModel />;
}
