"use client";

import { useEffect } from "react";
import usePlayerListStore from "@/stores/usePlayerListStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import isTypingIntoField from "@/game/controls/isTypingIntoField";
import { toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";

/**
 * Holding Tab shows who is online (the player list overlay) for as long as
 * it is held — a glance that takes neither the mouse nor the controls, so a
 * fight carries on under it. Not over a menu dialog or the game menu, whose
 * buttons Tab still moves between, nor while typing (the chat's own Tab
 * completes a name); over the game itself the browser never moves focus
 * with it. O opens (and closes) the Players dialog — the list with its
 * buttons: whisper, invite to the party, answer an invitation, run the
 * party — freeing the mouse, like the other menu keys.
 */
export default function usePlayerListKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code === "KeyO") {
        if (!isKeyboardClaimedElsewhere(event) && toggleMenuDialog("players")) {
          event.preventDefault();
        }
        return;
      }
      if (event.code !== "Tab") {
        return;
      }
      // A field, a menu dialog or the game menu keeps Tab for itself (the
      // chat completes a name; a dialog moves focus between its buttons)
      if (
        isTypingIntoField(event.target) ||
        isMenuDialogOpen() ||
        useGameMenuOpenStore.getState().open
      ) {
        return;
      }
      // Over the game itself, Tab is the list's: never a focus move
      event.preventDefault();
      if (isKeyboardClaimedElsewhere(event)) {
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
