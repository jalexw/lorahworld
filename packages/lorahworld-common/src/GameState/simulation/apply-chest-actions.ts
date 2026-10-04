// apply-chest-actions.ts
//
// Server-side resolution of `chestTransfer`: moving stacks between a chest
// (any container block) and the player's own inventory. Like the block
// edits, a malformed request throws (the socket layer already validated the
// wire schema) while an ineffective one — out of reach, no chest there, an
// empty slot, no room — is simply ignored. A transfer that moves anything
// rewrites the chest's contents in place and logs it as a `blockUpdated`
// (broadcast to the world, persisted with the block's row) beside the
// owner's `inventoryUpdated`.

import type { ChestTransferRequest } from "@/SocketEvents/ChestTransferRequest";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import {
  getWorldBlockContents,
  type BlockCellPosition,
} from "@/Blocks/Block";
import { getWorldBlock, setWorldBlockContents } from "@/Blocks/WorldBlockData";
import {
  storeInContainer,
  takeAllFromContainer,
  takeFromContainer,
  type IContainerTransferResult,
} from "@/Inventory/container-transfers";
import {
  validateBlockEditActor,
  type IBlockEditSimulationOpts,
} from "./apply-block-edit";

export function resolveChestTransfer(
  opts: IBlockEditSimulationOpts,
  request: ChestTransferRequest,
  now: number = Date.now(),
): void {
  if (request.type !== "chestTransfer") {
    throw new TypeError(
      "Invalid request instance for a chest transfer! type !== 'chestTransfer'",
    );
  }
  const { state } = opts;
  const cell: BlockCellPosition = [
    request.position[0],
    request.position[1],
    request.position[2],
  ];
  if (!validateBlockEditActor(opts, request.uid, cell)) {
    return;
  }
  const block = getWorldBlock(state.blocks, cell);
  const contents = block ? getWorldBlockContents(block) : null;
  const inventory = state.player_inventories[request.uid];
  if (!contents || !inventory) {
    return;
  }
  const result: IContainerTransferResult | null = transfer(
    request,
    contents,
    inventory.slots,
    now,
  );
  if (!result?.changed) {
    return;
  }
  const filled = setWorldBlockContents(state.blocks, cell, result.container);
  if (!filled) {
    return;
  }
  inventory.slots = result.inventory;
  opts.log({ kind: "blockUpdated", block: filled, by_uid: request.uid });
  opts.logInventory({ kind: "inventoryUpdated", uid: request.uid });
}

function transfer(
  request: ChestTransferRequest,
  contents: readonly (IInventoryItem | null)[],
  inventory: readonly (IInventoryItem | null)[],
  now: number,
): IContainerTransferResult | null {
  switch (request.action) {
    case "take":
      return request.slot === undefined
        ? null
        : takeFromContainer(contents, inventory, request.slot, now);
    case "store":
      return request.slot === undefined
        ? null
        : storeInContainer(contents, inventory, request.slot, now);
    case "take_all":
      return takeAllFromContainer(contents, inventory, now);
  }
}
