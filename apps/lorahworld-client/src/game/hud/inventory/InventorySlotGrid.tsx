"use client";

import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import {
  HOTBAR_SLOT_COUNT,
  INVENTORY_ROW_LENGTH,
  getItemTypeDefinition,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";
import { slotKeyLabel } from "../Hotbar";
import ItemSlotContents from "./ItemSlotContents";

export interface InventorySlotGridProps {
  slots: readonly (IInventoryItem | null)[];
  /** The slot picked up by the cursor (highlighted), if any. */
  pickedSlot: number | null;
  /** The equipped hotbar slot (marked, since it is what the character holds). */
  equippedSlot: number;
  /** The slot a stack is being dragged out of (dimmed), if any. */
  dragSourceSlot: number | null;
  /** The slot the dragged item would land in (highlighted), if any. */
  dropTargetSlot: number | null;
  onSlotClick: (index: number) => void;
  /** A press on an occupied slot, which may become a drag. */
  onSlotPointerDown: (index: number, event: ReactPointerEvent) => void;
}

interface SlotButtonProps {
  index: number;
  item: IInventoryItem | null;
  picked: boolean;
  equipped: boolean;
  dragSource: boolean;
  dropTarget: boolean;
  keyLabel: string | null;
  onClick: (index: number) => void;
  onPointerDown: (index: number, event: ReactPointerEvent) => void;
}

function SlotButton({
  index,
  item,
  picked,
  equipped,
  dragSource,
  dropTarget,
  keyLabel,
  onClick,
  onPointerDown,
}: SlotButtonProps): ReactElement {
  const name: string | null = item
    ? getItemTypeDefinition(item.item_type_id).display_name
    : null;
  const label: string = name
    ? `${name}${item && item.quantity > 1 ? ` ×${item.quantity}` : ""}`
    : "Empty slot";
  return (
    <button
      type="button"
      aria-label={`Inventory slot ${index + 1}: ${label}`}
      aria-pressed={picked}
      title={name ?? undefined}
      data-inventory-slot={index}
      onClick={(): void => {
        onClick(index);
      }}
      onPointerDown={
        item
          ? (event): void => {
              onPointerDown(index, event);
            }
          : undefined
      }
      className={cn(
        "relative aspect-square w-full rounded-md border-2 bg-black/40 transition-colors",
        // touch-none: a finger dragging a stack moves it (useInventoryDrag)
        // rather than scrolling the dialog
        "pointer-events-auto touch-none hover:cursor-pointer",
        picked || dropTarget
          ? "border-sky-400 bg-sky-400/20"
          : equipped
            ? "border-yellow-400"
            : "border-gray-400/60 hover:border-gray-200",
        dragSource && "opacity-40",
      )}
    >
      {keyLabel !== null && (
        <span className="absolute left-1 top-0.5 text-[10px] font-semibold text-white/80">
          {keyLabel}
        </span>
      )}
      <ItemSlotContents item={item} />
    </button>
  );
}

/**
 * Every inventory slot as a grid: the backpack rows on top and the hotbar
 * row beneath them (visually separated, with its number-key labels), all
 * indexed as one inventory so a stack is moved between the two by dragging
 * it from one slot to the other, or by clicking one and then the other.
 */
export default function InventorySlotGrid({
  slots,
  pickedSlot,
  equippedSlot,
  dragSourceSlot,
  dropTargetSlot,
  onSlotClick,
  onSlotPointerDown,
}: InventorySlotGridProps): ReactElement {
  const backpack = slots
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => index >= HOTBAR_SLOT_COUNT);
  const hotbar = slots
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => index < HOTBAR_SLOT_COUNT);
  const gridStyle = {
    gridTemplateColumns: `repeat(${INVENTORY_ROW_LENGTH}, minmax(0, 1fr))`,
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Backpack"
        className="grid gap-1"
        style={gridStyle}
      >
        {backpack.map(({ item, index }) => (
          <SlotButton
            key={index}
            index={index}
            item={item}
            picked={pickedSlot === index}
            equipped={false}
            dragSource={dragSourceSlot === index}
            dropTarget={dropTargetSlot === index}
            keyLabel={null}
            onClick={onSlotClick}
            onPointerDown={onSlotPointerDown}
          />
        ))}
      </div>
      <div
        role="group"
        aria-label="Hotbar"
        className="grid gap-1 border-t pt-3"
        style={gridStyle}
      >
        {hotbar.map(({ item, index }) => (
          <SlotButton
            key={index}
            index={index}
            item={item}
            picked={pickedSlot === index}
            equipped={equippedSlot === index}
            dragSource={dragSourceSlot === index}
            dropTarget={dropTargetSlot === index}
            keyLabel={slotKeyLabel(index)}
            onClick={onSlotClick}
            onPointerDown={onSlotPointerDown}
          />
        ))}
      </div>
    </div>
  );
}
