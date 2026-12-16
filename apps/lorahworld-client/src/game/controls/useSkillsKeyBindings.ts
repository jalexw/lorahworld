"use client";

import { useEffect } from "react";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";

/**
 * K opens (and closes) the skills dialog, freeing the mouse while it is
 * open and taking it back to looking around as K closes it (see
 * `menu-dialog-toggles.ts`). It will not open over another menu dialog (the
 * inventory menu, the map, an open chest): one dialog at a time.
 */
export default function useSkillsKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyK" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (toggleMenuDialog("skills")) {
        event.preventDefault();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
