"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import {
  listEquipmentSlotDefinitions,
  type EquipmentSlotDefinition,
  type EquipmentSlotId,
  type EquipmentState,
} from "@lorahworld/common/Equipment";
import { getItemTypeDefinition, type IInventoryItem } from "@lorahworld/common/Inventory";
import InventoryMenuPanel from "./InventoryMenuPanel";
import ItemSlotContents from "./ItemSlotContents";

export interface InventoryEquipmentPanelProps {
  /** What the player wears; undefined until the server has said. */
  equipment: EquipmentState | undefined;
  /** The picked-up inventory stack (if any) — a wearable one can be put on. */
  pickedItem: IInventoryItem | null;
  /** Click on a slot: puts the picked wearable on, or takes the worn item off. */
  onSlotClick: (slot: EquipmentSlotId) => void;
}

function EquipmentSlotButton({
  definition,
  worn,
  canReceivePicked,
  onClick,
}: {
  definition: EquipmentSlotDefinition;
  worn: IInventoryItem | null;
  canReceivePicked: boolean;
  onClick: () => void;
}): ReactElement {
  const name: string | null = worn
    ? getItemTypeDefinition(worn.item_type_id).display_name
    : null;
  return (
    <div className="flex flex-row items-center gap-2">
      <button
        type="button"
        aria-label={`${definition.display_name}: ${name ?? "nothing worn"}`}
        title={
          canReceivePicked
            ? `Wear the picked item on the ${definition.display_name.toLowerCase()}`
            : name
              ? `Take off ${name}`
              : definition.description
        }
        onClick={onClick}
        className={cn(
          "relative aspect-square w-12 shrink-0 rounded-md border-2 bg-black/40 transition-colors",
          "pointer-events-auto hover:cursor-pointer",
          canReceivePicked
            ? "border-sky-400 bg-sky-400/20"
            : "border-gray-400/60 hover:border-gray-200",
        )}
      >
        <ItemSlotContents item={worn} />
      </button>
      <div className="flex min-w-0 flex-col">
        <span className="text-xs font-medium">{definition.display_name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {name ?? "Nothing"}
        </span>
      </div>
    </div>
  );
}

/**
 * The equipment doll: one slot per place gear is worn (see the equipment
 * slot registry). Pick up a wearable in the item grid and click a slot to
 * put it on (the server swaps out whatever was there into the vacated
 * inventory slot); click a worn item to take it off into the first free
 * slot. Everything is server-authoritative: the panel re-renders from the
 * `playerEquipmentUpdated` snapshot.
 */
export default function InventoryEquipmentPanel({
  equipment,
  pickedItem,
  onSlotClick,
}: InventoryEquipmentPanelProps): ReactElement {
  const pickedWearableSlot: EquipmentSlotId | null = pickedItem
    ? (getItemTypeDefinition(pickedItem.item_type_id).wearable?.slot ?? null)
    : null;
  return (
    <InventoryMenuPanel
      title="Equipment"
      description={
        pickedWearableSlot
          ? "Click the highlighted slot to wear the picked item"
          : "Click a worn item to take it off"
      }
    >
      <div className="flex flex-col gap-2">
        {listEquipmentSlotDefinitions().map((definition) => (
          <EquipmentSlotButton
            key={definition.slot_id}
            definition={definition}
            worn={equipment?.[definition.slot_id] ?? null}
            canReceivePicked={pickedWearableSlot === definition.slot_id}
            onClick={(): void => {
              onSlotClick(definition.slot_id);
            }}
          />
        ))}
      </div>
    </InventoryMenuPanel>
  );
}
