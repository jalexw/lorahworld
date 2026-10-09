"use client";

// chest-controls.ts
//
// The right click's chest half (see chest-right-click.ts for the rule): if
// the crosshair rests on a chest within reach, open the chest dialog —
// freeing the mouse, as the inventory key does — instead of whatever the
// held item would do. Nothing is sent: the dialog's clicks are the requests.

import { blockCellKey } from "@lorahworld/common/Blocks";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import useBlocksStore from "@/stores/useBlocksStore";
import useChestDialogStore from "@/stores/useChestDialogStore";
import { resolveChestRightClick } from "./chest-right-click";

/** Open the aimed chest's dialog; false (and nothing done) when no chest is aimed at. */
export function openAimedChest(uid: string): boolean {
  const block_map = useBlocksStore.getState().block_map;
  const chest = resolveChestRightClick(computeAimedWorldTarget(uid), (x, y, z) =>
    block_map[blockCellKey(x, y, z)],
  );
  if (!chest) {
    return false;
  }
  if (typeof document !== "undefined" && document.pointerLockElement) {
    document.exitPointerLock();
    suppressTrailingContextMenu();
  }
  useChestDialogStore.getState().openChest(chest.cell);
  return true;
}

/** How long after opening a chest its right click's context menu is held back. */
const TRAILING_CONTEXT_MENU_WINDOW_MS = 1000 as const satisfies number;

/**
 * The right click that opened the chest also frees the mouse, and some
 * platforms fire its `contextmenu` on release — after the pointer lock is
 * gone, when the combat controls no longer swallow it — which would pop the
 * browser's menu over the dialog. Swallow that one.
 */
function suppressTrailingContextMenu(): void {
  const onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    stop();
  };
  const stop = (): void => {
    clearTimeout(timeout);
    window.removeEventListener("contextmenu", onContextMenu, true);
  };
  const timeout = setTimeout(stop, TRAILING_CONTEXT_MENU_WINDOW_MS);
  window.addEventListener("contextmenu", onContextMenu, true);
}

export default openAimedChest;
