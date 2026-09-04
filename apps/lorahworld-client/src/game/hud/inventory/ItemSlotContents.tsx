"use client";

import type { ReactElement } from "react";
import {
  getItemTypeDefinition,
  type IInventoryItem,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";

export interface ItemSlotContentsProps {
  item: IInventoryItem | null;
}

/**
 * What a slot shows for the stack it holds: the item type's pixel art icon
 * and, for stacks of more than one, the count in the corner. Shared by the
 * hotbar and the inventory menu so a stack looks the same in both.
 */
export default function ItemSlotContents({
  item,
}: ItemSlotContentsProps): ReactElement | null {
  if (!item) {
    return null;
  }
  const definition: ItemTypeDefinition = getItemTypeDefinition(
    item.item_type_id,
  );
  return (
    <>
      <img
        src={definition.icon_path}
        alt={definition.display_name}
        draggable={false}
        className="h-full w-full select-none object-contain p-1.5 [image-rendering:pixelated]"
      />
      {item.quantity > 1 && (
        <span
          aria-label={`${item.quantity} in stack`}
          className="absolute bottom-0.5 right-1 text-xs font-bold leading-none text-white [text-shadow:0_0_2px_#000,0_0_3px_#000]"
        >
          {item.quantity}
        </span>
      )}
    </>
  );
}
