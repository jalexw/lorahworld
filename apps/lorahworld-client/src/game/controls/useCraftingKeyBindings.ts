"use client";

import { useEffect } from "react";
import useCraftingDialogStore from "@/stores/useCraftingDialogStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";

/**
 * B opens (and closes) the crafting dialog, freeing the mouse while it is
 * open. It will not open over another menu dialog (the inventory menu, the
 * skills, the map, an open chest): one dialog at a time. A right click on
 * a crafting station opens it too (see `game/crafting/station-controls.ts`).
 */
export default function useCraftingKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyB" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (isMenuDialogOpen("crafting")) {
        return;
      }
      event.preventDefault();
      const crafting = useCraftingDialogStore.getState();
      if (!crafting.open && document.pointerLockElement) {
        document.exitPointerLock();
      }
      crafting.toggleCrafting();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
