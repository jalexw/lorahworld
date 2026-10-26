"use client";

// station-controls.ts
//
// The right click's crafting station half (see station-right-click.ts for
// the rule): if the crosshair rests on a station, open the crafting dialog
// at it — freeing the mouse, as the B key does — instead of whatever the
// held item would do. Nothing is sent: the dialog's buttons are the
// requests.

import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import useBlocksStore from "@/stores/useBlocksStore";
import { blockAtCell } from "@/stores/block-chunks";
import useCraftingDialogStore from "@/stores/useCraftingDialogStore";
import { releasePointerForDialog } from "@/game/controls/release-pointer-for-dialog";
import { resolveCraftingStationRightClick } from "./station-right-click";

/** Open the crafting dialog at the aimed station; false (and nothing done) when none is aimed at. */
export function openAimedCraftingStation(uid: string): boolean {
  const { block_chunks } = useBlocksStore.getState();
  const aimed = resolveCraftingStationRightClick(computeAimedWorldTarget(uid), (x, y, z) =>
    blockAtCell(block_chunks, x, y, z),
  );
  if (!aimed) {
    return false;
  }
  releasePointerForDialog();
  useCraftingDialogStore.getState().openAtStation(aimed.station);
  return true;
}

export default openAimedCraftingStation;
