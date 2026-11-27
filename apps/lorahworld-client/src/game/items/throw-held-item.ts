"use client";

// throw-held-item.ts
//
// Throwing one of the held item on the ground in front of the character,
// with the throw's arm swing: the Q key's and a gamepad's D-pad down. The
// server takes it out of the slot and drops it along the camera's yaw.

import type GameServerConnection from "@/lib/GameServerConnection";
import useInventoryStore from "@/stores/useInventoryStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";

/** How long the throw gesture (the melee swing) overrides the movement clip. */
const THROW_ACTION_ANIMATION_SECONDS = 0.35;

/** Throw one of the selected hotbar slot's item; whether there was one to throw. */
export function throwHeldItem(connection: GameServerConnection, uid: string): boolean {
  const inventory = useInventoryStore.getState();
  const equipped = inventory.slots[inventory.selectedSlotIndex] ?? null;
  if (!equipped) {
    return false;
  }
  useLocalPlayerCombatStore
    .getState()
    .triggerAction("attacking", THROW_ACTION_ANIMATION_SECONDS * 1000);
  connection.dropInventoryItem({
    type: "dropInventoryItem",
    uid,
    slot: inventory.selectedSlotIndex,
    quantity: 1,
    yaw: useCameraOrientationStore.getState().yaw,
    timestamp: Date.now(),
  });
  return true;
}

export default throwHeldItem;
