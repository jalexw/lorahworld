"use client";

import { useEffect } from "react";
import type { AnnounceDungeonStatusEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useDungeonStatusStore from "@/stores/useDungeonStatusStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";

/**
 * Keeps the dungeon status store current from `dungeonStatus` events. An
 * event naming a world other than the one this client joined (the tail of
 * a dungeon just left, still in flight) is ignored.
 */
export default function useHandleDungeonStatusEvent(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onDungeonStatus(event: AnnounceDungeonStatusEvent): void {
      if (cancel) return;
      if (useJoinedWorldStore.getState().world !== event.world) {
        return;
      }
      useDungeonStatusStore.getState().setDungeonStatus(event);
    }

    connection.io.on("dungeonStatus", onDungeonStatus);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("dungeonStatus", onDungeonStatus);
    };
  }, [connectionRef]);
}
