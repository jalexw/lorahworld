"use client";

// switch-held-ability.ts
//
// Switching the held weapon to its next (or previous) ability — a staff
// between its own spell and the learned spells bound to it, a sword
// between its slash and its techniques — with the equip swap's sound: the
// R key's (Shift+R back) and a gamepad's.

import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useItemAbilitySelectionStore from "@/stores/useItemAbilitySelectionStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { nextHeldAbilityIndex, resolveHeldAbilities } from "./held-ability";

/** Switch the held weapon's ability; whether it had another to switch to. */
export function switchHeldAbility(direction: 1 | -1): boolean {
  const inventory = useInventoryStore.getState();
  const held = resolveHeldAbilities(
    inventory.slots[inventory.selectedSlotIndex] ?? null,
    useSkillsStore.getState().skills,
    useItemAbilitySelectionStore.getState().selected,
  );
  const next: number | null = nextHeldAbilityIndex(held, direction);
  if (!held || next === null) {
    return false;
  }
  useItemAbilitySelectionStore.getState().select(held.item.item_id, next);
  playSoundEffect("equip_swap");
  return true;
}

export default switchHeldAbility;
