"use client";

import { useEffect, useRef } from "react";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import useInventoryStore from "@/stores/useInventoryStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import {
  beginHeldItemSwap,
  getHeldItemSwapHandoffAtMs,
  type HeldItemSwap,
} from "@/game/items/heldItemSwap";

/**
 * Plays the equip swish whenever the equipped hotbar item changes, timed to
 * the pocket swap's handoff — the instant the stowed item is gone and the
 * new one starts out of the pocket.
 *
 * The sound is wired here, at the inventory (the event site), rather than
 * inside `useHeldItemSwapAnimation`: that hook runs once per hand showing
 * the item — the third-person rig stays mounted while the first-person view
 * model is up — so playing from it would double the swish. This hook runs
 * the same pure swap timeline off the equipped item type, so its handoff
 * lands on the very frame the hands switch models, including when a swap
 * interrupts another (the timer is re-armed for the new handoff, and a swap
 * that has nothing to stow hands off, and swishes, immediately).
 */
export default function useHeldItemSwapSound(): void {
  const equippedItemTypeId: ItemTypeId | null = useInventoryStore(
    (state) => state.slots[state.selectedSlotIndex]?.item_type_id ?? null,
  );
  const heldRef = useRef<ItemTypeId | null>(equippedItemTypeId);
  const swapRef = useRef<HeldItemSwap | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (heldRef.current === equippedItemTypeId) {
      return;
    }
    const nowMs: number = performance.now();
    const swap: HeldItemSwap = beginHeldItemSwap({
      current: swapRef.current,
      held: heldRef.current,
      incoming: equippedItemTypeId,
      nowMs,
    });
    heldRef.current = equippedItemTypeId;
    swapRef.current = swap;

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    const delayMs: number = Math.max(0, getHeldItemSwapHandoffAtMs(swap) - nowMs);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      playSoundEffect("equip_swap");
    }, delayMs);
  }, [equippedItemTypeId]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);
}
