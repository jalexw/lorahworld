"use client";

import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";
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
  /** The slot a stack is being dragged out of (dimmed), if any. */
  dragSourceSlot: number | null;
  /** The slot the dragged stack would land in (highlighted), if any. */
  dropTargetSlot: number | null;
  onSlotClick: (index: number) => void;
  /** A press on an occupied slot, which may become a drag. */
  onSlotPointerDown: (index: number, event: ReactPointerEvent) => void;
}

/**
 * A chest's slots as rows the width of the hotbar (a chest of 20 is two
 * rows of 10), drawn like the inventory grid so a stack looks the same on
 * either side. Clicking a stack takes it; each slot is marked with
 * `data-chest-slot` so a stack can be dragged out of it, or onto it (see
 * `useInventoryDrag`).
 */
export default function ChestSlotGrid({
  slots,
  dragSourceSlot,
  dropTargetSlot,
  onSlotClick,
  onSlotPointerDown,
}: ChestSlotGridProps): ReactElement {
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
            title={name ? `${name} — click to take, or drag it` : undefined}
            data-chest-slot={index}
            onClick={(): void => {
              onSlotClick(index);
            }}
            onPointerDown={
              item
                ? (event): void => {
                    onSlotPointerDown(index, event);
                  }
                : undefined
            }
            className={cn(
              "relative aspect-square w-full rounded-md border-2 bg-black/40 transition-colors",
              // touch-none: a finger dragging a stack moves it rather than
              // scrolling the dialog
              "pointer-events-auto touch-none",
              dropTargetSlot === index
                ? "border-sky-400 bg-sky-400/20"
                : item
                  ? "border-gray-400/60 hover:cursor-pointer hover:border-primary"
                  : "border-gray-400/30",
              dragSourceSlot === index && "opacity-40",
            )}
          >
            <ItemSlotContents item={item} />
          </button>
        );
      })}
    </div>
  );
}
