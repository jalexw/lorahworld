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
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import ItemSlotContents from "./inventory/ItemSlotContents";

interface HotbarSlotProps {
  item: IInventoryItem | null;
  index: number;
  selected: boolean;
  /** Smaller slots, so ten fit between the touch controls' thumbs. */
  compact: boolean;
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
  compact,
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
        "relative rounded-md border-2 bg-black/40 transition-colors",
        compact ? "h-9 w-9 sm:h-10 sm:w-10" : "h-11 w-11 sm:h-14 sm:w-14",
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
 * clicking (tapping); the equipped slot's item is held by the player's
 * character. The rest of the inventory opens with the I key. With the touch
 * controls on the slots are drawn smaller, so all ten fit between the
 * stick and the action buttons on a phone held sideways.
 */
export function Hotbar(): ReactElement {
  useHotbarKeyBindings();
  const compact: boolean = useTouchControlsStore((state) => state.enabled);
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
        "absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2",
        "flex rounded-lg bg-black/30 p-1 backdrop-blur-sm",
        compact ? "gap-0.5 sm:gap-1" : "gap-1 sm:gap-1.5",
      )}
    >
      {hotbarSlots(slots).map((item, index) => (
        <HotbarSlot
          key={index}
          item={item}
          index={index}
          selected={index === selectedSlotIndex}
          compact={compact}
          onSelect={selectSlot}
        />
      ))}
    </div>
  );
}

export default Hotbar;
