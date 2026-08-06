"use client";

import { useEffect } from "react";
import useChatStore from "@/stores/useChatStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/**
 * Opens the chat input Minecraft-style: T starts an empty message, / starts a
 * command with the slash prefilled. Closing and sending are handled by the
 * chat input itself (Esc / Enter).
 */
export function useChatOpenKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isTypingIntoField(event.target)) {
        return;
      }
      if (useGameMenuOpenStore.getState().open) {
        return;
      }
      if (useChatStore.getState().open) {
        return;
      }
      let draft: string;
      if (event.key === "/") {
        draft = "/";
      } else if (event.key.toLowerCase() === "t") {
        draft = "";
      } else {
        return;
      }
      // Keep the keystroke from reaching the page (Firefox binds / to quick
      // find, and the opening key must not leak into the chat input).
      event.preventDefault();
      // Free the mouse so mouse-look pauses while typing.
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      useChatStore.getState().openChat(draft);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}

export default useChatOpenKeyBindings;
