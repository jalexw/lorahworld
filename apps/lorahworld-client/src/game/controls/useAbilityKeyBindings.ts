"use client";

import { useEffect } from "react";
import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useItemAbilitySelectionStore from "@/stores/useItemAbilitySelectionStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { nextHeldAbilityIndex, resolveHeldAbilities } from "@/game/abilities/held-ability";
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
      const inventory = useInventoryStore.getState();
      const held = resolveHeldAbilities(
        inventory.slots[inventory.selectedSlotIndex] ?? null,
        useSkillsStore.getState().skills,
        useItemAbilitySelectionStore.getState().selected,
      );
      const next = nextHeldAbilityIndex(held, event.shiftKey ? -1 : 1);
      if (!held || next === null) {
        return;
      }
      event.preventDefault();
      useItemAbilitySelectionStore.getState().select(held.item.item_id, next);
      playSoundEffect("equip_swap");
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [uid]);
}
