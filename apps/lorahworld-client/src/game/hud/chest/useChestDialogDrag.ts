"use client";

import { useCallback } from "react";
import type { BlockCellPosition } from "@lorahworld/common/Blocks";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useInventoryStore from "@/stores/useInventoryStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import {
  chestTransferForDrop,
  resolveChestDialogDrop,
} from "@/game/chests/chest-dialog-drop";
import {
  getInventoryDragEndpointItem,
  type TInventoryDragEndpoint,
} from "../inventory/inventory-drag";
import useInventoryDrag, { type IUseInventoryDragResult } from "../inventory/useInventoryDrag";

export interface IUseChestDialogDragOptions {
  /** Whether the dialog is open (a close abandons a drag in flight). */
  open: boolean;
  uid: string;
  /** The open chest's cell. */
  cell: BlockCellPosition | null;
  /** The chest's slots, or null once it is gone. */
  contents: readonly (IInventoryItem | null)[] | null;
  /** The player's inventory slots. */
  slots: readonly (IInventoryItem | null)[];
}

export interface IChestDialogDrag extends IUseInventoryDragResult {
  /** The stack being dragged, if any. */
  dragItem: IInventoryItem | null;
  /** The slot under the pointer, when letting go there would do something. */
  dropTarget: TInventoryDragEndpoint | null;
}

const noop = (): void => {};

/**
 * The chest dialog's drag and drop, on the inventory menu's drag hook: a
 * drop is resolved when it lands (`resolveChestDialogDrop`) — into, out of
 * or within the chest a `chestTransfer` naming the slot it lands in, within
 * the inventory a `moveInventoryItem` — and nothing moves locally; while
 * dragging, the dialog shows the dragged stack and the slot it would land in.
 */
export default function useChestDialogDrag({
  open,
  uid,
  cell,
  contents,
  slots,
}: IUseChestDialogDragOptions): IChestDialogDrag {
  const connectionRef = useGameServerConnectionRef();
  const onDrop = useCallback(
    (source: TInventoryDragEndpoint, target: TInventoryDragEndpoint): void => {
      if (!cell || !contents) {
        return;
      }
      const drop = resolveChestDialogDrop(
        source,
        target,
        contents,
        useInventoryStore.getState().slots,
      );
      if (drop?.kind === "chest_transfer") {
        playSoundEffect("equip_swap");
        connectionRef.current?.chestTransfer(
          chestTransferForDrop(drop, { uid, cell, timestamp: Date.now() }),
        );
      } else if (drop?.kind === "inventory_move") {
        connectionRef.current?.moveInventoryItem({
          type: "moveInventoryItem",
          uid,
          from_slot: drop.from_slot,
          to_slot: drop.to_slot,
          timestamp: Date.now(),
        });
      }
    },
    [cell, contents, uid, connectionRef],
  );
  const dragging = useInventoryDrag({ enabled: open, onDragStart: noop, onDrop });
  const { drag } = dragging;
  const dragItem = drag
    ? getInventoryDragEndpointItem(drag.source, slots, undefined, contents ?? [])
    : null;
  const dropTarget =
    drag && resolveChestDialogDrop(drag.source, drag.target, contents ?? [], slots)
      ? drag.target
      : null;
  return { ...dragging, dragItem, dropTarget };
}
