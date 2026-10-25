"use client";

// useSyncHeldItemSelection.ts
//
// Tells the server which hotbar slot the local player holds — whenever it
// changes, and again each time a world session begins (`worldJoined`
// records the joined world after the server has queued the join, so the
// world hears it after the player is in) — so everyone else sees what is
// in this player's hand (`playerHeldItemUpdated`), a burning torch and its
// light included. Store subscriptions, not selectors: switching items
// re-renders nothing here.

import { useEffect } from "react";
import { HOTBAR_SLOT_COUNT } from "@lorahworld/common/Inventory";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useInventoryStore from "@/stores/useInventoryStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";

export default function useSyncHeldItemSelection(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    function announce(): void {
      const connection = connectionRef.current;
      if (!connection || useJoinedWorldStore.getState().world === null) {
        return;
      }
      const slot: number = useInventoryStore.getState().selectedSlotIndex;
      if (!Number.isInteger(slot) || slot < 0 || slot >= HOTBAR_SLOT_COUNT) {
        return;
      }
      connection.selectHeldItem({
        type: "selectHeldItem",
        uid,
        hotbar_slot: slot,
        timestamp: Date.now(),
      });
    }

    announce();
    const stopInventory = useInventoryStore.subscribe((state, previous) => {
      if (state.selectedSlotIndex !== previous.selectedSlotIndex) {
        announce();
      }
    });
    const stopWorld = useJoinedWorldStore.subscribe((state, previous) => {
      if (state.world !== previous.world && state.world !== null) {
        announce();
      }
    });
    return (): void => {
      stopInventory();
      stopWorld();
    };
  }, [connectionRef, uid]);
}
