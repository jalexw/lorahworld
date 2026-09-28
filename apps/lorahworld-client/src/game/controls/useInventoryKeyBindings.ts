"use client";

import { useEffect } from "react";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";

/** How long the throw gesture (the melee swing) overrides the movement clip. */
const THROW_ACTION_ANIMATION_SECONDS = 0.35;

/**
 * Inventory keys, Minecraft-style: I opens (and closes) the inventory menu,
 * freeing the mouse while it is open; Q throws one of the equipped item on
 * the ground in front of the character. Neither does anything while the
 * full-screen map or the skills dialog is open.
 */
export default function useInventoryKeyBindings(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (useMapOpenStore.getState().open || useSkillsOpenStore.getState().open) {
        return; // one dialog at a time: Esc (or its key) closes the other first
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
