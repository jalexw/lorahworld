"use client";

import { useEffect } from "react";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import useServerPlayerListStore from "@/stores/useServerPlayerListStore";

/**
 * Keeps `useServerPlayerListStore` current for as long as the connection
 * lives: asks the server for its player list once, then takes every list
 * it sends (it sends one whenever who is online or where changes). Mounted
 * once per connection by `GameServerPlayerListWatcher`; the list is
 * forgotten when the connection goes.
 */
function useHandleServerPlayerListEvent(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }
    function onServerPlayerList(event: AnnounceServerPlayerListEvent): void {
      if (event.type !== "serverPlayerList") {
        throw new TypeError(
          "onServerPlayerList handler triggered without event 'type' set to 'serverPlayerList'!",
        );
      }
      useServerPlayerListStore.getState().setPlayerList(event);
    }
    connection.io.on("serverPlayerList", onServerPlayerList);
    connection.queryServerPlayerList();
    return () => {
      connection.io.off("serverPlayerList", onServerPlayerList);
      useServerPlayerListStore.getState().clearPlayerList();
    };
  }, []);
}

export { useHandleServerPlayerListEvent, useHandleServerPlayerListEvent as default };
