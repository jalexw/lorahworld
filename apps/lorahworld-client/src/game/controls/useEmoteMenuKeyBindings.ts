"use client";

import { useEffect } from "react";
import useEmoteMenuStore from "@/stores/useEmoteMenuStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";

/**
 * G opens (and closes) the emote menu, freeing the mouse while it is open.
 * Like the other menu dialogs it will not open over another one.
 */
export default function useEmoteMenuKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyG" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (isMenuDialogOpen("emotes")) {
        return;
      }
      event.preventDefault();
      const menu = useEmoteMenuStore.getState();
      if (!menu.open && document.pointerLockElement) {
        document.exitPointerLock();
      }
      menu.toggleEmotes();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
