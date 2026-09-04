"use client";

import type { ReactElement } from "react";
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
  onSlotClick: (index: number) => void;
}

interface SlotButtonProps {
  index: number;
  item: IInventoryItem | null;
  picked: boolean;
  equipped: boolean;
  keyLabel: string | null;
  onClick: (index: number) => void;
}

function SlotButton({
  index,
  item,
  picked,
  equipped,
  keyLabel,
  onClick,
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
      onClick={(): void => {
        onClick(index);
      }}
      className={cn(
        "relative aspect-square w-full rounded-md border-2 bg-black/40 transition-colors",
        "pointer-events-auto hover:cursor-pointer",
        picked
          ? "border-sky-400 bg-sky-400/20"
          : equipped
            ? "border-yellow-400"
            : "border-gray-400/60 hover:border-gray-200",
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
 * indexed as one inventory so a stack is moved between the two by clicking
 * one slot and then the other.
 */
export default function InventorySlotGrid({
  slots,
  pickedSlot,
  equippedSlot,
  onSlotClick,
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
            keyLabel={null}
            onClick={onSlotClick}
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
            keyLabel={slotKeyLabel(index)}
            onClick={onSlotClick}
          />
        ))}
      </div>
    </div>
  );
}
