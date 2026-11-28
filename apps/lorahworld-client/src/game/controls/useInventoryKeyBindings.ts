"use client";

import { useEffect } from "react";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { throwHeldItem } from "@/game/items/throw-held-item";

/**
 * Inventory keys, Minecraft-style: I opens (and closes) the inventory menu,
 * freeing the mouse while it is open; Q throws one of the equipped item on
 * the ground in front of the character. Neither does anything while
 * another menu dialog (the map, the skills, an open chest) is open.
 */
export default function useInventoryKeyBindings(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (isMenuDialogOpen("inventory")) {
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
        const connection = connectionRef.current;
        if (connection && throwHeldItem(connection, uid)) {
          event.preventDefault();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [connectionRef, uid]);
}
