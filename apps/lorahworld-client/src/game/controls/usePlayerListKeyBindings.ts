"use client";

import { useEffect } from "react";
import usePlayerListStore from "@/stores/usePlayerListStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/**
 * Holding Tab shows who is online (the player list overlay) for as long as
 * it is held — a glance that takes neither the mouse nor the controls, so a
 * fight carries on under it. Not over a menu dialog or while typing (the
 * chat's own Tab completes a name). The game owns Tab: the browser never
 * moves focus with it here.
 */
export default function usePlayerListKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "Tab" || isTypingIntoField(event.target)) {
        return;
      }
      event.preventDefault();
      if (isKeyboardClaimedElsewhere(event) || isMenuDialogOpen()) {
        return;
      }
      usePlayerListStore.getState().setPeeking(true);
    }

    function handleKeyUp(event: KeyboardEvent): void {
      if (event.code === "Tab") {
        usePlayerListStore.getState().setPeeking(false);
      }
    }

    // A Tab still held when the window loses focus never sees its key up
    function stopPeeking(): void {
      usePlayerListStore.getState().setPeeking(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", stopPeeking);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", stopPeeking);
      stopPeeking();
    };
  }, []);
}
