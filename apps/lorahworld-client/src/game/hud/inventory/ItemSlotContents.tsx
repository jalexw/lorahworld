"use client";

import type { ReactElement } from "react";
import {
  getItemTypeDefinition,
  type IInventoryItem,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import { getWearableDefinition } from "@lorahworld/common/Equipment";

export interface ItemSlotContentsProps {
  item: IInventoryItem | null;
}

/**
 * The colour a dyeable item's icon is tinted, or null for anything drawn
 * as-is: only a tintable wearable is tinted, in its dye or its default.
 */
export function getItemIconTint(item: IInventoryItem): string | null {
  const wearable = getWearableDefinition(item.item_type_id);
  if (!wearable || !wearable.tintable) {
    return null;
  }
  return item.color ?? wearable.default_color;
}

/**
 * What a slot shows for the stack it holds: the item type's pixel art icon
 * and, for stacks of more than one, the count in the corner. Shared by the
 * hotbar and the inventory menu so a stack looks the same in both. A dyed
 * piece of clothing (drawn in greys) is tinted its colour: the tint fills
 * the icon's silhouette (a CSS mask) and the grey shading multiplies over it.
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
  const tint: string | null = getItemIconTint(item);
  const iconClassName =
    "h-full w-full select-none object-contain p-1.5 [image-rendering:pixelated]";
  return (
    <>
      {tint ? (
        <span
          aria-hidden
          className="absolute inset-0 block"
          style={{
            backgroundColor: tint,
            WebkitMaskImage: `url(${definition.icon_path})`,
            maskImage: `url(${definition.icon_path})`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
            // The mask is the unpadded icon; shrink it to the padded box
            margin: "0.375rem",
            imageRendering: "pixelated",
          }}
        />
      ) : null}
      <img
        src={definition.icon_path}
        alt={definition.display_name}
        draggable={false}
        className={iconClassName}
        style={tint ? { mixBlendMode: "multiply", position: "relative" } : undefined}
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
