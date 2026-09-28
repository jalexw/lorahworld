"use client";

import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import InventoryMenuPanel from "./InventoryMenuPanel";
import InventoryStatsPanel from "./InventoryStatsPanel";
import InventorySlotGrid from "./InventorySlotGrid";
import InventoryEquipmentPanel from "./InventoryEquipmentPanel";
import InventoryAbilitiesPanel from "./InventoryAbilitiesPanel";
import useSkillsStore from "@/stores/useSkillsStore";
import {
  buildItemAbilitiesPanelView,
  pickAbilitiesPanelSlot,
} from "@/game/abilities/item-abilities-panel-view";
import type { SkillId } from "@lorahworld/common/SkillTrees";
import { nextInventoryMenuSelection } from "./inventory-menu-selection";
import { nextEquipmentMenuAction } from "./equipment-menu-selection";
import { usePlayerEquipment } from "@/stores/useEquipmentStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import type { EquipmentSlotId } from "@lorahworld/common/Equipment";

/**
 * The inventory menu (I key): the character panel beside the item grid.
 * Organizing is click-to-move — pick a stack up by clicking it, put it down
 * by clicking another slot — and each completed move is sent to the server,
 * whose `inventoryUpdated` snapshot is what the grid re-renders from. The
 * picked stack can also be thrown on the ground from here.
 */
export default function InventoryDialog(): ReactElement {
  const open = useInventoryOpenStore((state) => state.open);
  const setOpen = useInventoryOpenStore((state) => state.setOpen);
  const slots = useInventoryStore((state) => state.slots);
  const synced = useInventoryStore((state) => state.synced);
  const equippedSlot = useInventoryStore((state) => state.selectedSlotIndex);
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const equipment = usePlayerEquipment(uid);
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
      const { picked, move } = nextInventoryMenuSelection(
        pickedSlot,
        index,
        useInventoryStore.getState().slots,
      );
      setPickedSlot(picked);
      if (move) {
        connectionRef.current?.moveInventoryItem({
          type: "moveInventoryItem",
          uid,
          from_slot: move.from_slot,
          to_slot: move.to_slot,
          timestamp: Date.now(),
        });
      }
    },
    [pickedSlot, connectionRef, uid],
  );

  const dropPicked = useCallback(
    (quantity: number | undefined): void => {
      if (pickedSlot === null) {
        return;
      }
      connectionRef.current?.dropInventoryItem({
        type: "dropInventoryItem",
        uid,
        slot: pickedSlot,
        ...(quantity !== undefined ? { quantity } : {}),
        yaw: useCameraOrientationStore.getState().yaw,
        timestamp: Date.now(),
      });
      setPickedSlot(null);
    },
    [pickedSlot, connectionRef, uid],
  );

  const pickedItem = pickedSlot !== null ? (slots[pickedSlot] ?? null) : null;

  const onEquipmentSlotClick = useCallback(
    (slot: EquipmentSlotId): void => {
      const action = nextEquipmentMenuAction(pickedSlot, pickedItem, slot, equipment);
      if (!action) {
        return;
      }
      playSoundEffect("equip_swap");
      if (action.kind === "equip") {
        connectionRef.current?.equipItem({
          type: "equipItem",
          uid,
          inventory_slot: action.inventory_slot,
          timestamp: Date.now(),
        });
        setPickedSlot(null);
      } else {
        connectionRef.current?.unequipItem({
          type: "unequipItem",
          uid,
          equipment_slot: action.equipment_slot,
          timestamp: Date.now(),
        });
      }
    },
    [pickedSlot, pickedItem, equipment, connectionRef, uid],
  );
  // The abilities panel: the picked-up weapon, else the held one
  const skills = useSkillsStore((state) => state.skills);
  const abilitiesView = useMemo(() => {
    const index = pickAbilitiesPanelSlot(slots, pickedSlot, equippedSlot);
    return index === null ? null : buildItemAbilitiesPanelView(slots, index, skills);
  }, [slots, pickedSlot, equippedSlot, skills]);
  const onSetAbility = useCallback(
    (ability_slot: number, skill_id: SkillId | null): void => {
      if (!abilitiesView) {
        return;
      }
      playSoundEffect("equip_swap");
      connectionRef.current?.setItemAbility({
        type: "setItemAbility",
        uid,
        inventory_slot: abilitiesView.inventory_slot,
        ability_slot,
        skill_id,
        timestamp: Date.now(),
      });
    },
    [abilitiesView, connectionRef, uid],
  );

  const pickedName: string | null = pickedItem
    ? getItemTypeDefinition(pickedItem.item_type_id).display_name
    : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Inventory</DialogTitle>
          <DialogDescription>
            Click a stack to pick it up, then click a slot to move or swap it —
            or an equipment slot to wear it. Pick up (or hold) a staff or a
            sword to bind your learned abilities to it. Press I or Esc to close.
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
              pickedItem={pickedItem}
              onSlotClick={onEquipmentSlotClick}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <InventoryMenuPanel
              title="Items"
              description={
                synced
                  ? pickedName
                    ? `Holding ${pickedName} — click a slot to put it down`
                    : "Backpack above, hotbar below"
                  : "Waiting for the server's inventory…"
              }
            >
              <InventorySlotGrid
                slots={slots}
                pickedSlot={pickedSlot}
                equippedSlot={equippedSlot}
                onSlotClick={onSlotClick}
              />
            </InventoryMenuPanel>
            <InventoryAbilitiesPanel view={abilitiesView} onSetAbility={onSetAbility} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex flex-row gap-2">
            <Button
              variant="outline"
              disabled={pickedItem === null}
              onClick={(): void => {
                dropPicked(1);
              }}
              className="hover:cursor-pointer pointer-events-auto"
            >
              Drop one
            </Button>
            <Button
              variant="outline"
              disabled={pickedItem === null}
              onClick={(): void => {
                dropPicked(undefined);
              }}
              className="hover:cursor-pointer pointer-events-auto"
            >
              Drop stack
            </Button>
          </div>
          <DialogClose asChild>
            <Button className="hover:cursor-pointer pointer-events-auto">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
