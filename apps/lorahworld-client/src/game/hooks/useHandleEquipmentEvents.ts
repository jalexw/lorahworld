"use client";

import { useEffect } from "react";
import type { AnnouncePlayerEquipmentUpdatedEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useEquipmentStore from "@/stores/useEquipmentStore";

/**
 * Mirrors every `playerEquipmentUpdated` snapshot into the equipment store:
 * the local player's own gear (the inventory menu's equipment panel and the
 * first-person sleeve read it) and everyone else's (their rigs dress from
 * it). A player who leaves takes their entry with them through
 * `useHandlePlayerLeftEvent`.
 */
export default function useHandleEquipmentEvents(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onPlayerEquipmentUpdated(
      event: AnnouncePlayerEquipmentUpdatedEvent,
    ): void {
      if (cancel) return;
      useEquipmentStore.getState().setPlayerEquipment(event.uid, event.equipment);
    }

    connection.io.on("playerEquipmentUpdated", onPlayerEquipmentUpdated);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("playerEquipmentUpdated", onPlayerEquipmentUpdated);
    };
  }, [connectionRef]);
}
