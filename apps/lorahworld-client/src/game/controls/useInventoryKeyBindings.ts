"use client";

import { useEffect } from "react";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import isTypingIntoField from "@/game/controls/isTypingIntoField";

/** How long the throw gesture (the melee swing) overrides the movement clip. */
const THROW_ACTION_ANIMATION_SECONDS = 0.35;

/**
 * Whether a key press should be ignored because some other UI owns the
 * keyboard right now (typing, the game menu, the chat input).
 */
function isKeyboardClaimedElsewhere(event: KeyboardEvent): boolean {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
    return true;
  }
  if (isTypingIntoField(event.target)) {
    return true;
  }
  if (useGameMenuOpenStore.getState().open) {
    return true;
  }
  if (useChatStore.getState().open) {
    return true;
  }
  return false;
}

/**
 * Inventory keys, Minecraft-style: I opens (and closes) the inventory menu,
 * freeing the mouse while it is open; Q throws one of the equipped item on
 * the ground in front of the character.
 */
export default function useInventoryKeyBindings(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isKeyboardClaimedElsewhere(event)) {
        return;
      }
      const inventoryMenu = useInventoryOpenStore.getState();
      if (event.code === "KeyI") {
        event.preventDefault();
        if (!inventoryMenu.open && document.pointerLockElement) {
          document.exitPointerLock();
        }
        inventoryMenu.toggleInventory();
        return;
      }
      if (event.code === "KeyQ") {
        if (inventoryMenu.open) {
          return; // the menu has its own drop buttons
        }
        const inventory = useInventoryStore.getState();
        const equipped = inventory.slots[inventory.selectedSlotIndex] ?? null;
        const connection = connectionRef.current;
        if (!equipped || !connection) {
          return;
        }
        event.preventDefault();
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
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [connectionRef, uid]);
}
