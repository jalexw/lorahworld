"use client";

import { useEffect } from "react";
import usePerfOverlayStore from "@/stores/usePerfOverlayStore";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/**
 * F3 toggles the performance overlay. It works over the game menu and chat
 * (it is a diagnostic, not a game action) but not while typing into a field;
 * the browser's own F3 (find next) is suppressed.
 */
export default function usePerfOverlayKeyBinding(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "F3" || event.repeat || isTypingIntoField(event.target)) {
        return;
      }
      event.preventDefault();
      usePerfOverlayStore.getState().toggle();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
