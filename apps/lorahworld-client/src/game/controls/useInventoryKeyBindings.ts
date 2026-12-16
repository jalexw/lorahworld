"use client";

import { useEffect } from "react";
import { isMenuDialogOpen } from "@/stores/menu-dialogs";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import isKeyboardClaimedElsewhere from "@/game/controls/isKeyboardClaimedElsewhere";
import { toggleMenuDialog } from "@/game/controls/menu-dialog-toggles";
import { throwHeldItem } from "@/game/items/throw-held-item";

/**
 * Inventory keys, Minecraft-style: I opens (and closes) the inventory menu,
 * freeing the mouse while it is open, and closes an open chest too — either
 * way taking the mouse back to looking around (see `menu-dialog-toggles.ts`);
 * Q throws one of the equipped item on the ground in front of the
 * character. Neither does anything while another menu dialog (the map, the
 * skills) is open.
 */
export default function useInventoryKeyBindings(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isKeyboardClaimedElsewhere(event)) {
        return;
      }
      if (event.code === "KeyI") {
        if (toggleMenuDialog("inventory")) {
          event.preventDefault();
        }
        return;
      }
      if (event.code === "KeyQ") {
        if (isMenuDialogOpen()) {
          return; // the inventory menu has its own drop buttons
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
