"use client";

import { useEffect } from "react";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";

/**
 * G opens (and closes) the emote menu, freeing the mouse while it is open
 * and taking it back to looking around as G closes it (see
 * `menu-dialog-toggles.ts`). Like the other menu dialogs it will not open
 * over another one.
 */
export default function useEmoteMenuKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyG" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (toggleMenuDialog("emotes")) {
        event.preventDefault();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
