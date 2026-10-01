"use client";

// useHandleWorldJoinedEvent.ts
//
// Handles the server announcing the world this client's join landed in
// (`worldJoined`, sent before the socket hears anything from that world).
// Everything received before it belongs to wherever the player was — most
// importantly the tail of a world being swapped away from, which keeps
// streaming chunks, mobs and cracks until the server handles the leave the
// rejoin remount sends — so the world-scoped stores start over here (see
// world-session/begin-world-session.ts), along with the loading flags that
// such a stale spawn or chunk may have set.
//
// Mounted beside useWillToLive, which sends the join: both register in the
// same commit, so the answer can never arrive before this listens.

import { useEffect } from "react";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import { resetWorldSessionLoadingFlags } from "@/lib/GameInitialLoadingState";
import { beginWorldSession } from "@/game/world-session";
import type { AnnounceWorldJoinedEvent } from "@lorahworld/common/SocketEvents";

function useHandleWorldJoinedEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const setLoading = useGameLoadingStateDispatch();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onWorldJoined(event: AnnounceWorldJoinedEvent): void {
      if (cancel) {
        return;
      }
      beginWorldSession(event);
      setLoading(resetWorldSessionLoadingFlags);
    }

    connection.io.on("worldJoined", onWorldJoined);

    return (): void => {
      cancel = true;
      connection.io.off("worldJoined", onWorldJoined);
    };
  }, [connectionRef, setLoading]);
}

export { useHandleWorldJoinedEvent, useHandleWorldJoinedEvent as default };
