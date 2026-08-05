"use client";

import { useEffect } from "react";
import useCameraViewModeStore from "@/stores/useCameraViewModeStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/** Keyboard code that swaps between first- and third-person camera views. */
const TOGGLE_CAMERA_VIEW_CODE = "KeyV";

/** Toggles the camera view mode when the player presses V. */
export function useCameraViewKeyBindings(): void {
  const toggleMode = useCameraViewModeStore((state) => state.toggleMode);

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
      if (event.code !== TOGGLE_CAMERA_VIEW_CODE) {
        return;
      }
      toggleMode();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [toggleMode]);
}

export default useCameraViewKeyBindings;
