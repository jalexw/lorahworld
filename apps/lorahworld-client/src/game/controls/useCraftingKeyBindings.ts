"use client";

import { useEffect } from "react";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";

/**
 * B opens (and closes) the crafting dialog, freeing the mouse while it is
 * open and taking it back to looking around as B closes it (see
 * `menu-dialog-toggles.ts`). It will not open over another menu dialog (the
 * inventory menu, the skills, the map, an open chest): one dialog at a
 * time. A right click on a crafting station opens it too (see
 * `game/crafting/station-controls.ts`).
 */
export default function useCraftingKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyB" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (toggleMenuDialog("crafting")) {
        event.preventDefault();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
