"use client";

import { useEffect } from "react";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";

/**
 * M opens (and closes) the full-screen map, freeing the mouse while it is
 * open. It will not open over the inventory menu: one dialog at a time.
 */
export default function useMapKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyM" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (useInventoryOpenStore.getState().open) {
        return;
      }
      event.preventDefault();
      const map = useMapOpenStore.getState();
      if (!map.open && document.pointerLockElement) {
        document.exitPointerLock();
      }
      map.toggleMap();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
