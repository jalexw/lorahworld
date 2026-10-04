// chest-dialog-rules.ts
//
// The chest dialog's decisions, pure so they are tested without a DOM:
// which `chestTransfer` request a click makes (taking a chest slot's stack,
// storing an inventory slot's, taking everything) — none for a click on an
// empty slot or "Take all" on an empty chest, which the server would ignore
// anyway — and whether the dialog may stay open: only while the chest is
// still there, the player is alive and within the server's block reach of it.

import {
  getWorldBlockContents,
  isBlockCellWithinInteractionReach,
  isContainerBlockType,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { IInventoryItem } from "@lorahworld/common/Inventory";
import type { ChestTransferRequest } from "@lorahworld/common/SocketEvents";

/** A click in the chest dialog. */
export type TChestDialogClick =
  | { kind: "chest_slot"; slot: number }
  | { kind: "inventory_slot"; slot: number }
  | { kind: "take_all" };

export interface IChestTransferContext {
  uid: string;
  /** The open chest's cell. */
  cell: BlockCellPosition;
  /** The chest's slots (see `getWorldBlockContents`). */
  contents: readonly (IInventoryItem | null)[];
  /** The player's inventory slots. */
  inventory: readonly (IInventoryItem | null)[];
  timestamp: number;
}

/** The request a click sends, or null when it would move nothing. */
export function chestTransferForClick(
  click: TChestDialogClick,
  { uid, cell, contents, inventory, timestamp }: IChestTransferContext,
): ChestTransferRequest | null {
  const position: BlockCellPosition = [cell[0], cell[1], cell[2]];
  const base = { type: "chestTransfer" as const, uid, position, timestamp };
  switch (click.kind) {
    case "chest_slot":
      return contents[click.slot] ? { ...base, action: "take", slot: click.slot } : null;
    case "inventory_slot":
      return inventory[click.slot] ? { ...base, action: "store", slot: click.slot } : null;
    case "take_all":
      return contents.some(Boolean) ? { ...base, action: "take_all" } : null;
  }
}

/** The open chest's slots, or null once the cell no longer holds a container. */
export function chestDialogContents(
  block: WorldBlockDefinition | undefined,
): (IInventoryItem | null)[] | null {
  if (!block || !isContainerBlockType(block.block_type)) {
    return null;
  }
  return getWorldBlockContents(block);
}

export interface IChestDialogStayOpenOpts {
  /** The open chest's cell. */
  cell: BlockCellPosition;
  /** What is in that cell now, if anything. */
  block: WorldBlockDefinition | undefined;
  /** The local player's (predicted) feet position, if known. */
  position: readonly [number, number, number] | null;
  /** Whether the local player is dead. */
  dead: boolean;
}

/**
 * Whether the chest dialog may stay open: the chest is still there (not
 * broken, not replaced), the player is alive, and still within the reach
 * the server checks every transfer against.
 */
export function shouldChestDialogStayOpen({
  cell,
  block,
  position,
  dead,
}: IChestDialogStayOpenOpts): boolean {
  if (dead || !position || chestDialogContents(block) === null) {
    return false;
  }
  return isBlockCellWithinInteractionReach(position, cell);
}
