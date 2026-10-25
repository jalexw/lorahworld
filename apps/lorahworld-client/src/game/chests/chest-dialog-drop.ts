// chest-dialog-drop.ts
//
// Drag and drop in the chest dialog, pure like `chest-dialog-rules.ts`: what
// letting go of a dragged stack asks the server for. A chest stack dropped
// on one of your slots is taken into it, one of yours dropped on a chest
// slot is stored there and a chest stack dropped on another chest slot is
// moved within the chest — each a `chestTransfer` naming its `to_slot` —
// while one of yours dropped on another of your slots is an ordinary
// `moveInventoryItem`. Wherever it lands it moves, merges onto a matching
// stack or swaps with what lay there, as the server decides. An empty
// source, the slot it came from, a slot past the chest's last or an
// equipment slot (the dialog shows none) is nothing.

import type { BlockCellPosition } from "@lorahworld/common/Blocks";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import type { ChestTransferRequest } from "@lorahworld/common/SocketEvents";
import {
  getInventoryDragEndpointItem,
  isSameInventoryDragEndpoint,
  type TInventoryDragEndpoint,
} from "@/game/hud/inventory/inventory-drag";

/** A drop that moves a stack into, out of or within the chest. */
export interface IChestDialogTransferDrop {
  kind: "chest_transfer";
  action: "take" | "store" | "move";
  /** The chest slot (`take`, `move`) or inventory slot (`store`) it came from. */
  slot: number;
  /** The inventory slot (`take`) or chest slot (`store`, `move`) it lands in. */
  to_slot: number;
}

/** What letting go of a drag in the chest dialog does. */
export type TChestDialogDrop =
  | IChestDialogTransferDrop
  | { kind: "inventory_move"; from_slot: number; to_slot: number };

/** Resolve a drop against the chest's slots and the player's inventory. */
export function resolveChestDialogDrop(
  source: TInventoryDragEndpoint,
  target: TInventoryDragEndpoint | null,
  contents: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
): TChestDialogDrop | null {
  if (!target || isSameInventoryDragEndpoint(source, target)) {
    return null;
  }
  if (source.kind === "equipment" || target.kind === "equipment") {
    return null;
  }
  if (!getInventoryDragEndpointItem(source, inventory, undefined, contents)) {
    return null;
  }
  if (target.kind === "chest" && target.slot >= contents.length) {
    return null;
  }
  if (source.kind === "chest") {
    const action = target.kind === "chest" ? "move" : "take";
    return { kind: "chest_transfer", action, slot: source.slot, to_slot: target.slot };
  }
  return target.kind === "chest"
    ? { kind: "chest_transfer", action: "store", slot: source.slot, to_slot: target.slot }
    : { kind: "inventory_move", from_slot: source.slot, to_slot: target.slot };
}

export interface IChestDropRequestContext {
  uid: string;
  /** The open chest's cell. */
  cell: BlockCellPosition;
  timestamp: number;
}

/** The `chestTransfer` request a drop into, out of or within the chest sends. */
export function chestTransferForDrop(
  { action, slot, to_slot }: IChestDialogTransferDrop,
  { uid, cell, timestamp }: IChestDropRequestContext,
): ChestTransferRequest {
  const position: BlockCellPosition = [cell[0], cell[1], cell[2]];
  return { type: "chestTransfer", uid, position, action, slot, to_slot, timestamp };
}
