"use client";

import { useCallback, useMemo, type ReactElement } from "react";
import {
  Button,
  cn,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import GameDialogClose from "@/game/hud/dialog/GameDialogClose";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useChestDialogStore from "@/stores/useChestDialogStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { blockAtCell } from "@/stores/block-chunks";
import useInventoryStore from "@/stores/useInventoryStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import {
  chestDialogContents,
  chestTransferForClick,
  type TChestDialogClick,
} from "@/game/chests/chest-dialog-rules";
import InventoryMenuPanel from "../inventory/InventoryMenuPanel";
import InventorySlotGrid from "../inventory/InventorySlotGrid";
import InventoryDragGhost from "../inventory/InventoryDragGhost";
import ChestSlotGrid from "./ChestSlotGrid";
import useChestDialogAutoClose from "./useChestDialogAutoClose";
import useChestDialogDrag from "./useChestDialogDrag";

/**
 * An open chest (right click on one): its slots above the player's own
 * inventory. Clicking a stack in the chest takes it, clicking one of yours
 * stores it, "Take all" empties the chest into your pockets — each a
 * `chestTransfer` request; nothing moves locally. A stack can also be
 * dragged onto the slot it should go in, on either side (see
 * `useChestDialogDrag`), as in the inventory menu. The chest's contents
 * come back on its block (every `blockUpdated`), the inventory as
 * `inventoryUpdated`, and the grids re-render from those. Like the
 * inventory menu it frees the mouse and pauses the game's controls while
 * open (see `menu-dialogs.ts`). The inventory key (I), a Close button or a
 * click outside closes it and takes the mouse back to looking around
 * (`menu-dialog-toggles.ts`, `GameDialogContent`); Escape closes it and
 * leaves the mouse free. It closes itself if the chest goes, the player
 * moves out of reach or dies.
 */
export default function ChestDialog(): ReactElement {
  useChestDialogAutoClose();
  const uid: string = useActiveUserUid();
  const connectionRef = useGameServerConnectionRef();
  const open = useChestDialogStore((state) => state.open);
  const cell = useChestDialogStore((state) => state.cell);
  const setOpen = useChestDialogStore((state) => state.setOpen);
  const block = useBlocksStore((state) =>
    cell ? blockAtCell(state.block_chunks, ...cell) : undefined,
  );
  const contents = useMemo(() => chestDialogContents(block), [block]);
  const slots = useInventoryStore((state) => state.slots);
  const synced = useInventoryStore((state) => state.synced);
  const equippedSlot = useInventoryStore((state) => state.selectedSlotIndex);
  const showing: boolean = open && contents !== null;
  const { drag, dragItem, dropTarget, onSlotPointerDown, ghostRef } = useChestDialogDrag({
    open: showing,
    uid,
    cell,
    contents,
    slots,
  });

  const send = useCallback(
    (click: TChestDialogClick): void => {
      if (!cell || !contents) {
        return;
      }
      const request = chestTransferForClick(click, {
        uid,
        cell,
        contents,
        inventory: useInventoryStore.getState().slots,
        timestamp: Date.now(),
      });
      if (request) {
        playSoundEffect("equip_swap");
        connectionRef.current?.chestTransfer(request);
      }
    },
    [cell, contents, uid, connectionRef],
  );

  const title: string = block ? getBlockTypeDefinition(block.block_type).display_name : "Chest";
  const empty: boolean = !contents || !contents.some(Boolean);
  const dragName: string | null = dragItem
    ? getItemTypeDefinition(dragItem.item_type_id).display_name
    : null;

  return (
    <Dialog open={showing} onOpenChange={setOpen}>
      <GameDialogContent
        className={cn(
          "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
          drag && "select-none [&_*]:!cursor-grabbing",
        )}
        // Focus nothing on open: a focused slot would take (or store) its
        // stack on a stray Enter or Space
        onOpenAutoFocus={(event): void => {
          event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">{title}</DialogTitle>
          <DialogDescription>
            Click a stack in the chest to take it, or one of yours to put it
            in — or drag it onto the slot it should go in. Press I or Esc to close.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <InventoryMenuPanel
            title={title}
            description={
              dragName
                ? `Moving ${dragName} — let go over a slot to put it there`
                : empty
                  ? "Empty"
                  : "Click a stack to take it, or drag it where it should go"
            }
          >
            <ChestSlotGrid
              slots={contents ?? []}
              dragSourceSlot={drag?.source.kind === "chest" ? drag.source.slot : null}
              dropTargetSlot={dropTarget?.kind === "chest" ? dropTarget.slot : null}
              onSlotClick={(slot): void => {
                send({ kind: "chest_slot", slot });
              }}
              onSlotPointerDown={(slot, event): void => {
                onSlotPointerDown({ kind: "chest", slot }, event);
              }}
            />
          </InventoryMenuPanel>
          <InventoryMenuPanel
            title="Your items"
            description={
              synced
                ? "Click a stack to put it in the chest — backpack above, hotbar below"
                : "Waiting for the server's inventory…"
            }
          >
            <InventorySlotGrid
              slots={slots}
              pickedSlot={null}
              equippedSlot={equippedSlot}
              dragSourceSlot={drag?.source.kind === "inventory" ? drag.source.slot : null}
              dropTargetSlot={dropTarget?.kind === "inventory" ? dropTarget.slot : null}
              onSlotClick={(slot): void => {
                send({ kind: "inventory_slot", slot });
              }}
              onSlotPointerDown={(slot, event): void => {
                onSlotPointerDown({ kind: "inventory", slot }, event);
              }}
            />
          </InventoryMenuPanel>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="outline"
            disabled={empty}
            onClick={(): void => {
              send({ kind: "take_all" });
            }}
            className="pointer-events-auto hover:cursor-pointer"
          >
            Take all
          </Button>
          <GameDialogClose asChild>
            <Button className="pointer-events-auto hover:cursor-pointer">Close</Button>
          </GameDialogClose>
        </DialogFooter>
      </GameDialogContent>
      <InventoryDragGhost item={dragItem} ghostRef={ghostRef} />
    </Dialog>
  );
}
