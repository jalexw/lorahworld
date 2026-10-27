"use client";

// chest-controls.ts
//
// The right click's chest half (see chest-right-click.ts for the rule): if
// the crosshair rests on a chest within reach, open the chest dialog —
// freeing the mouse, as the inventory key does — instead of whatever the
// held item would do. Nothing is sent: the dialog's clicks are the requests.

import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import useBlocksStore from "@/stores/useBlocksStore";
import { blockAtCell } from "@/stores/block-chunks";
import useChestDialogStore from "@/stores/useChestDialogStore";
import { releasePointerForDialog } from "@/game/controls/release-pointer-for-dialog";
import { resolveChestRightClick } from "./chest-right-click";

/** Open the aimed chest's dialog; false (and nothing done) when no chest is aimed at. */
export function openAimedChest(uid: string): boolean {
  const { block_chunks } = useBlocksStore.getState();
  const chest = resolveChestRightClick(computeAimedWorldTarget(uid), (x, y, z) =>
    blockAtCell(block_chunks, x, y, z),
  );
  if (!chest) {
    return false;
  }
  releasePointerForDialog();
  useChestDialogStore.getState().openChest(chest.cell);
  return true;
}

export default openAimedChest;
