"use client";

// useHandleHeldItemEvents.ts
//
// Mirrors every `playerHeldItemUpdated` into the held items store, so other
// players' rigs carry what they hold (a torch lights the ground round
// them). A player who leaves takes their entry with them through
// `useHandlePlayerLeftEvent`; a new world session clears the lot.

import { useEffect } from "react";
import type { AnnouncePlayerHeldItemUpdatedEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import usePlayerHeldItemsStore from "@/stores/usePlayerHeldItemsStore";

export default function useHandleHeldItemEvents(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onPlayerHeldItemUpdated(event: AnnouncePlayerHeldItemUpdatedEvent): void {
      if (cancel) return;
      usePlayerHeldItemsStore.getState().setPlayerHeldItem(event.uid, event.item_type_id);
    }

    connection.io.on("playerHeldItemUpdated", onPlayerHeldItemUpdated);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("playerHeldItemUpdated", onPlayerHeldItemUpdated);
    };
  }, [connectionRef]);
}
