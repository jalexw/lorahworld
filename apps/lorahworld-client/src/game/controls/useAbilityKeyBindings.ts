"use client";

import { useEffect } from "react";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { switchHeldAbility } from "@/game/abilities/switch-held-ability";
import { readPlayerGameMode } from "@/game/hooks/usePlayerGameMode";
import useActiveUserUid from "@/hooks/useActiveUserUid";

/**
 * R switches the held weapon to its next ability (Shift+R to the previous
 * one): a staff between its own spell and the learned spells bound to it, a
 * sword between its slash and its techniques. Nothing happens for an item
 * with nothing to switch to, or while a menu owns the keyboard — nor for a
 * map editor, whose R turns the prefab (useMapEditorKeyBindings).
 */
export default function useAbilityKeyBindings(): void {
  const uid: string = useActiveUserUid();
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.code !== "KeyR" || isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (isMenuDialogOpen() || readPlayerGameMode(uid).edits_map) {
        return;
      }
      if (switchHeldAbility(event.shiftKey ? -1 : 1)) {
        event.preventDefault();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [uid]);
}
