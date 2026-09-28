"use client";

import { useEffect } from "react";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";

/**
 * K opens (and closes) the skills dialog, freeing the mouse while it is
 * open. It will not open over the inventory menu or the map: one dialog at
 * a time.
 */
export default function useSkillsKeyBindings(): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyK" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (useInventoryOpenStore.getState().open || useMapOpenStore.getState().open) {
        return;
      }
      event.preventDefault();
      const skills = useSkillsOpenStore.getState();
      if (!skills.open && document.pointerLockElement) {
        document.exitPointerLock();
      }
      skills.toggleSkills();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
