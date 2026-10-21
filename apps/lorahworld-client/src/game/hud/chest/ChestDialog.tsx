"use client";

import { useCallback, useMemo, type ReactElement } from "react";
import {
  Button,
  DialogClose,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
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
import ChestSlotGrid from "./ChestSlotGrid";
import useChestDialogAutoClose from "./useChestDialogAutoClose";

const noop = (): void => {};

/**
 * An open chest (right click on one): its slots above the player's own
 * inventory. Clicking a stack in the chest takes it, clicking one of yours
 * stores it, "Take all" empties the chest into your pockets — each a
 * `chestTransfer` request; nothing moves locally. The chest's contents
 * come back on its block (every `blockUpdated`), the inventory as
 * `inventoryUpdated`, and the grids re-render from those. Like the
 * inventory menu it frees the mouse and pauses the game's controls while
 * open (see `menu-dialogs.ts`); Escape closes it, and it closes itself if
 * the chest goes, the player moves out of reach or dies.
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

  return (
    <Dialog open={open && contents !== null} onOpenChange={setOpen}>
      <GameDialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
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
            in. Press Esc to close.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <InventoryMenuPanel
            title={title}
            description={empty ? "Empty" : "Click a stack to take it"}
          >
            <ChestSlotGrid
              slots={contents ?? []}
              onSlotClick={(slot): void => {
                send({ kind: "chest_slot", slot });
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
              dragSourceSlot={null}
              dropTargetSlot={null}
              onSlotClick={(slot): void => {
                send({ kind: "inventory_slot", slot });
              }}
              onSlotPointerDown={noop}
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
          <DialogClose asChild>
            <Button className="pointer-events-auto hover:cursor-pointer">Close</Button>
          </DialogClose>
        </DialogFooter>
      </GameDialogContent>
    </Dialog>
  );
}
