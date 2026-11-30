"use client";

import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";
import {
  cn,
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import InventoryMenuPanel from "./InventoryMenuPanel";
import InventoryStatsPanel from "./InventoryStatsPanel";
import InventorySlotGrid from "./InventorySlotGrid";
import InventoryEquipmentPanel from "./InventoryEquipmentPanel";
import InventoryAbilitiesPanel from "./InventoryAbilitiesPanel";
import useSkillsWhileOpen from "@/game/hud/skills/useSkillsWhileOpen";
import {
  buildItemAbilitiesPanelView,
  pickAbilitiesPanelSlot,
} from "@/game/abilities/item-abilities-panel-view";
import type { SkillId } from "@lorahworld/common/SkillTrees";
import { nextInventoryMenuSelection } from "./inventory-menu-selection";
import { nextEquipmentMenuAction } from "./equipment-menu-selection";
import { isDyeStack } from "./inventory-dyeing";
import { usePlayerEquipment } from "@/stores/useEquipmentStore";
import type { EquipmentSlotId } from "@lorahworld/common/Equipment";
import useInventoryMenuCommands from "./useInventoryMenuCommands";
import useInventoryMenuDrag from "./useInventoryMenuDrag";
import InventoryDragGhost from "./InventoryDragGhost";
import InventoryDialogFooter from "./InventoryDialogFooter";

/**
 * The inventory menu (I key): the character panel beside the item grid.
 * Organizing is drag and drop — drag a stack onto another slot — or
 * click-to-move — pick a stack up by clicking it, put it down by clicking
 * another slot — and each completed move is sent to the server, whose
 * `inventoryUpdated` snapshot is what the grid re-renders from. Wearables
 * are put on and taken off the same ways, through the equipment panel. The
 * picked stack can also be thrown on the ground from here.
 */
export default function InventoryDialog(): ReactElement {
  const open = useInventoryOpenStore((state) => state.open);
  const setOpen = useInventoryOpenStore((state) => state.setOpen);
  const slots = useInventoryStore((state) => state.slots);
  const synced = useInventoryStore((state) => state.synced);
  const equippedSlot = useInventoryStore((state) => state.selectedSlotIndex);
  const uid: string = useActiveUserUid();
  const equipment = usePlayerEquipment(uid);
  const commands = useInventoryMenuCommands(uid);
  const [pickedSlot, setPickedSlot] = useState<number | null>(null);

  // Nothing stays "in hand" across a close, or once the server's snapshot
  // empties the picked slot from under the cursor
  useEffect(() => {
    if (!open) {
      setPickedSlot(null);
    }
  }, [open]);
  useEffect(() => {
    if (pickedSlot !== null && !slots[pickedSlot]) {
      setPickedSlot(null);
    }
  }, [slots, pickedSlot]);

  const onSlotClick = useCallback(
    (index: number): void => {
      const { picked, move, dye } = nextInventoryMenuSelection(
        pickedSlot,
        index,
        useInventoryStore.getState().slots,
      );
      setPickedSlot(picked);
      if (move) {
        commands.moveItem(move.from_slot, move.to_slot);
      }
      if (dye) {
        commands.dyeItem(dye.dye_slot, dye.target);
      }
    },
    [pickedSlot, commands],
  );

  const dropPicked = useCallback(
    (quantity: number | undefined): void => {
      if (pickedSlot === null) {
        return;
      }
      commands.dropItem(pickedSlot, quantity);
      setPickedSlot(null);
    },
    [pickedSlot, commands],
  );

  // Starting a drag lets go of any click-picked stack
  const onDragStart = useCallback((): void => {
    setPickedSlot(null);
  }, []);
  const { drag, dragItem, dropTarget, onSlotPointerDown, ghostRef } =
    useInventoryMenuDrag({ open, uid, slots, equipment, commands, onDragStart });

  const pickedItem = pickedSlot !== null ? (slots[pickedSlot] ?? null) : null;

  const onEquipmentSlotClick = useCallback(
    (slot: EquipmentSlotId): void => {
      const action = nextEquipmentMenuAction(pickedSlot, pickedItem, slot, equipment);
      if (action?.kind === "equip") {
        commands.equipItem(action.inventory_slot);
        setPickedSlot(null);
      } else if (action?.kind === "unequip") {
        commands.unequipItem(action.equipment_slot);
      } else if (action?.kind === "dye") {
        commands.dyeItem(action.dye_slot, { kind: "equipment", slot: action.equipment_slot });
      }
    },
    [pickedSlot, pickedItem, equipment, commands],
  );
  // The abilities panel: the picked-up weapon, else the held one
  const skills = useSkillsWhileOpen(open);
  const abilitiesView = useMemo(() => {
    const index = pickAbilitiesPanelSlot(slots, pickedSlot, equippedSlot);
    return index === null ? null : buildItemAbilitiesPanelView(slots, index, skills);
  }, [slots, pickedSlot, equippedSlot, skills]);
  const onSetAbility = useCallback(
    (ability_slot: number, skill_id: SkillId | null): void => {
      if (abilitiesView) {
        commands.setItemAbility(abilitiesView.inventory_slot, ability_slot, skill_id);
      }
    },
    [abilitiesView, commands],
  );

  const pickedName: string | null = pickedItem
    ? getItemTypeDefinition(pickedItem.item_type_id).display_name
    : null;
  const dragName: string | null = dragItem
    ? getItemTypeDefinition(dragItem.item_type_id).display_name
    : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <GameDialogContent
        className={cn(
          "max-h-[90vh] overflow-y-auto sm:max-w-3xl",
          drag && "select-none [&_*]:!cursor-grabbing",
        )}
      >
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Inventory</DialogTitle>
          <DialogDescription>
            Drag a stack onto another slot to move or swap it — or onto an
            equipment slot to wear it — or click it, then click where it goes.
            Pick up (or hold) a staff or a sword to bind your learned abilities
            to it; pick up a dye and click a garment to dye it. Press I or Esc
            to close.
          </DialogDescription>
        </DialogHeader>
        {/* One panel per section (see InventoryMenuPanel): the character
            sheet and the equipment doll beside the item grid, and under it
            the abilities of the picked-up or held weapon. */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <InventoryStatsPanel />
            <InventoryEquipmentPanel
              equipment={equipment}
              heldItem={
                drag ? (drag.source.kind === "inventory" ? dragItem : null) : pickedItem
              }
              dragging={drag !== null}
              dragSourceSlot={drag?.source.kind === "equipment" ? drag.source.slot : null}
              onSlotClick={onEquipmentSlotClick}
              onSlotPointerDown={(slot, event): void => {
                onSlotPointerDown({ kind: "equipment", slot }, event);
              }}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <InventoryMenuPanel
              title="Items"
              description={
                !synced
                  ? "Waiting for the server's inventory…"
                  : dragName
                    ? `Moving ${dragName} — let go over a slot to put it there`
                    : pickedName
                      ? isDyeStack(pickedItem)
                        ? `Holding ${pickedName} — click a garment (carried or worn) to dye it, or a slot to put it down`
                        : `Holding ${pickedName} — click a slot to put it down`
                      : "Backpack above, hotbar below"
              }
            >
              <InventorySlotGrid
                slots={slots}
                pickedSlot={pickedSlot}
                equippedSlot={equippedSlot}
                dragSourceSlot={drag?.source.kind === "inventory" ? drag.source.slot : null}
                dropTargetSlot={dropTarget?.kind === "inventory" ? dropTarget.slot : null}
                onSlotClick={onSlotClick}
                onSlotPointerDown={(index, event): void => {
                  onSlotPointerDown({ kind: "inventory", slot: index }, event);
                }}
              />
            </InventoryMenuPanel>
            <InventoryAbilitiesPanel view={abilitiesView} onSetAbility={onSetAbility} />
          </div>
        </div>
        <InventoryDialogFooter canDrop={pickedItem !== null} onDrop={dropPicked} />
      </GameDialogContent>
      <InventoryDragGhost item={dragItem} ghostRef={ghostRef} />
    </Dialog>
  );
}
