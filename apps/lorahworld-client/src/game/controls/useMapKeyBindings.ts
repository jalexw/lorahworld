"use client";

import { useEffect } from "react";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";

/**
 * M opens (and closes) the full-screen map, freeing the mouse while it is
 * open and taking it back to looking around as M closes it (see
 * `menu-dialog-toggles.ts`). It will not open over another menu dialog (the
 * inventory menu, the skills dialog, an open chest): one dialog at a time.
 */
export default function useMapKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyM" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (toggleMenuDialog("map")) {
        event.preventDefault();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
