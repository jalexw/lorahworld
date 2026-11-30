"use client";

import type { PointerEvent as ReactPointerEvent, ReactElement } from "react";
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
import { canDyeItem, findDyeForItemType } from "@lorahworld/common/Dyes";

export interface InventoryEquipmentPanelProps {
  /** What the player wears; undefined until the server has said. */
  equipment: EquipmentState | undefined;
  /**
   * The inventory stack picked up or being dragged (if any) — a wearable
   * one can be put on, so its slot is highlighted.
   */
  heldItem: IInventoryItem | null;
  /** Whether that stack is being dragged (rather than carried by clicks). */
  dragging: boolean;
  /** The slot a worn item is being dragged out of (dimmed), if any. */
  dragSourceSlot: EquipmentSlotId | null;
  /** Click on a slot: puts the picked wearable on, or takes the worn item off. */
  onSlotClick: (slot: EquipmentSlotId) => void;
  /** A press on a worn item, which may become a drag. */
  onSlotPointerDown: (slot: EquipmentSlotId, event: ReactPointerEvent) => void;
}

function EquipmentSlotButton({
  definition,
  worn,
  canReceivePicked,
  dragSource,
  onClick,
  onPointerDown,
}: {
  definition: EquipmentSlotDefinition;
  worn: IInventoryItem | null;
  canReceivePicked: boolean;
  dragSource: boolean;
  onClick: () => void;
  onPointerDown: (event: ReactPointerEvent) => void;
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
        data-equipment-slot={definition.slot_id}
        onClick={onClick}
        onPointerDown={worn ? onPointerDown : undefined}
        className={cn(
          "relative aspect-square w-12 shrink-0 rounded-md border-2 bg-black/40 transition-colors",
          "pointer-events-auto touch-none hover:cursor-pointer",
          canReceivePicked
            ? "border-sky-400 bg-sky-400/20"
            : "border-gray-400/60 hover:border-gray-200",
          dragSource && "opacity-40",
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
 * slot registry). Drag a wearable from the item grid onto its slot — or
 * pick it up there and click the slot — to put it on (the server swaps out
 * whatever was there into the vacated inventory slot); drag a worn item to
 * an empty inventory slot to take it off there, or click it to take it off
 * into the first free slot. Everything is server-authoritative: the panel
 * re-renders from the `playerEquipmentUpdated` snapshot.
 */
export default function InventoryEquipmentPanel({
  equipment,
  heldItem,
  dragging,
  dragSourceSlot,
  onSlotClick,
  onSlotPointerDown,
}: InventoryEquipmentPanelProps): ReactElement {
  const heldWearableSlot: EquipmentSlotId | null = heldItem
    ? (getItemTypeDefinition(heldItem.item_type_id).wearable?.slot ?? null)
    : null;
  // A dye in hand highlights every worn garment it would colour
  const heldDye = heldItem ? findDyeForItemType(heldItem.item_type_id) : null;
  const canDyeWorn = (slot: EquipmentSlotId): boolean =>
    heldDye !== null && canDyeItem(equipment?.[slot] ?? null, heldDye);
  return (
    <InventoryMenuPanel
      title="Equipment"
      description={
        heldWearableSlot
          ? dragging
            ? "Drop it on the highlighted slot to wear it"
            : "Click the highlighted slot to wear the picked item"
          : heldDye
            ? dragging
              ? "Drop it on a highlighted garment to dye it"
              : "Click a highlighted garment to dye it"
            : "Drag or click a worn item to take it off"
      }
    >
      <div className="flex flex-col gap-2">
        {listEquipmentSlotDefinitions().map((definition) => (
          <EquipmentSlotButton
            key={definition.slot_id}
            definition={definition}
            worn={equipment?.[definition.slot_id] ?? null}
            canReceivePicked={heldWearableSlot === definition.slot_id || canDyeWorn(definition.slot_id)}
            dragSource={dragSourceSlot === definition.slot_id}
            onClick={(): void => {
              onSlotClick(definition.slot_id);
            }}
            onPointerDown={(event): void => {
              onSlotPointerDown(definition.slot_id, event);
            }}
          />
        ))}
      </div>
    </InventoryMenuPanel>
  );
}
