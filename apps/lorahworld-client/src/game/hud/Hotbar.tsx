"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import {
  getItemTypeDefinition,
  hotbarSlots,
  type IInventoryItem,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import useInventoryStore from "@/stores/useInventoryStore";
import useHotbarKeyBindings from "@/game/controls/useHotbarKeyBindings";
import ItemSlotContents from "./inventory/ItemSlotContents";

interface HotbarSlotProps {
  item: IInventoryItem | null;
  index: number;
  selected: boolean;
  onSelect: (index: number) => void;
}

/** The number key that equips this slot (slots 1-9, then 0 for the tenth). */
export function slotKeyLabel(index: number): string {
  return String((index + 1) % 10);
}

function HotbarSlot({
  item,
  index,
  selected,
  onSelect,
}: HotbarSlotProps): ReactElement {
  const definition: ItemTypeDefinition | null = item
    ? getItemTypeDefinition(item.item_type_id)
    : null;

  return (
    <button
      type="button"
      aria-label={
        definition
          ? `Equip hotbar slot ${slotKeyLabel(index)} (${definition.display_name}${item && item.quantity > 1 ? ` ×${item.quantity}` : ""})`
          : `Equip hotbar slot ${slotKeyLabel(index)} (empty)`
      }
      aria-pressed={selected}
      title={definition?.display_name}
      onClick={(): void => {
        onSelect(index);
      }}
      className={cn(
        "relative h-11 w-11 rounded-md border-2 sm:h-14 sm:w-14",
        "bg-black/40 transition-colors",
        selected
          ? "border-yellow-400 bg-black/60"
          : "border-gray-400/60 hover:border-gray-200",
      )}
    >
      <span className="absolute left-1 top-0.5 text-[10px] font-semibold text-white/80">
        {slotKeyLabel(index)}
      </span>
      <ItemSlotContents item={item} />
    </button>
  );
}

/**
 * The inventory hotbar pinned to the bottom of the screen: the first row of
 * the inventory. Slots are equipped with the number keys (1-9, 0) or by
 * clicking; the equipped slot's item is held by the player's character. The
 * rest of the inventory opens with the I key.
 */
export function Hotbar(): ReactElement {
  useHotbarKeyBindings();
  const slots = useInventoryStore((state) => state.slots);
  const selectedSlotIndex = useInventoryStore(
    (state) => state.selectedSlotIndex,
  );
  const selectSlot = useInventoryStore((state) => state.selectSlot);

  return (
    <div
      role="toolbar"
      aria-label="Inventory hotbar"
      className={cn(
        "absolute bottom-3 left-1/2 -translate-x-1/2",
        "flex gap-1 rounded-lg bg-black/30 p-1 backdrop-blur-sm sm:gap-1.5",
      )}
    >
      {hotbarSlots(slots).map((item, index) => (
        <HotbarSlot
          key={index}
          item={item}
          index={index}
          selected={index === selectedSlotIndex}
          onSelect={selectSlot}
        />
      ))}
    </div>
  );
}

export default Hotbar;
