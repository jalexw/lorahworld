"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import {
  INVENTORY_ROW_LENGTH,
  getItemTypeDefinition,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";
import ItemSlotContents from "../inventory/ItemSlotContents";

export interface ChestSlotGridProps {
  /** The chest's slots, empty ones null. */
  slots: readonly (IInventoryItem | null)[];
  onSlotClick: (index: number) => void;
}

/**
 * A chest's slots as rows the width of the hotbar (a chest of 20 is two
 * rows of 10), drawn like the inventory grid so a stack looks the same on
 * either side. Clicking a stack takes it.
 */
export default function ChestSlotGrid({ slots, onSlotClick }: ChestSlotGridProps): ReactElement {
  return (
    <div
      role="group"
      aria-label="Chest slots"
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${INVENTORY_ROW_LENGTH}, minmax(0, 1fr))` }}
    >
      {slots.map((item, index) => {
        const name: string | null = item
          ? getItemTypeDefinition(item.item_type_id).display_name
          : null;
        const label: string = name
          ? `${name}${item && item.quantity > 1 ? ` ×${item.quantity}` : ""}`
          : "Empty slot";
        return (
          <button
            key={index}
            type="button"
            aria-label={`Chest slot ${index + 1}: ${label}`}
            title={name ? `${name} — click to take` : undefined}
            disabled={!item}
            onClick={(): void => {
              onSlotClick(index);
            }}
            className={cn(
              "relative aspect-square w-full rounded-md border-2 bg-black/40 transition-colors",
              "pointer-events-auto",
              item
                ? "border-gray-400/60 hover:cursor-pointer hover:border-primary"
                : "border-gray-400/30",
            )}
          >
            <ItemSlotContents item={item} />
          </button>
        );
      })}
    </div>
  );
}
