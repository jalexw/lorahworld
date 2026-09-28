"use client";

import { useEffect } from "react";
import useInventoryStore from "@/stores/useInventoryStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/**
 * Keyboard codes that equip a hotbar slot: the digit row (and numpad), with
 * 1-9 mapping to the first nine slots and 0 to the tenth.
 */
const DIGIT_CODE_TO_SLOT_INDEX: Record<string, number> = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Digit4: 3,
  Digit5: 4,
  Digit6: 5,
  Digit7: 6,
  Digit8: 7,
  Digit9: 8,
  Digit0: 9,
  Numpad1: 0,
  Numpad2: 1,
  Numpad3: 2,
  Numpad4: 3,
  Numpad5: 4,
  Numpad6: 5,
  Numpad7: 6,
  Numpad8: 7,
  Numpad9: 8,
  Numpad0: 9,
};

/** Equips hotbar slots when the player presses the matching number key. */
export function useHotbarKeyBindings(): void {
  const selectSlot = useInventoryStore((state) => state.selectSlot);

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
      if (useInventoryOpenStore.getState().open) {
        return;
      }
      if (useSkillsOpenStore.getState().open) {
        return;
      }
      const slotIndex: number | undefined =
        DIGIT_CODE_TO_SLOT_INDEX[event.code];
      if (slotIndex === undefined) {
        return;
      }
      selectSlot(slotIndex);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectSlot]);
}

export default useHotbarKeyBindings;
