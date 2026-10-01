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
// such a stale spawn or chunk may have set. An announcement that names
// another player or character than the one this client controls is
// ignored (logged), never acted on.
//
// Mounted beside useWillToLive, which sends the join: both register in the
// same commit, so the answer can never arrive before this listens.

import { useEffect } from "react";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import { resetWorldSessionLoadingFlags } from "@/lib/GameInitialLoadingState";
import { beginWorldSession } from "@/game/world-session";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import type { AnnounceWorldJoinedEvent } from "@lorahworld/common/SocketEvents";

function useHandleWorldJoinedEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const setLoading = useGameLoadingStateDispatch();
  const controlledPlayer: ControlledPlayer = useControlledPlayer();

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
      if (!beginWorldSession(event, controlledPlayer)) {
        console.warn(
          `Ignoring worldJoined for player '${event.uid}' as character '${event.character_id}': this client plays '${controlledPlayer.uid}' as '${controlledPlayer.character_id}'.`,
        );
        return;
      }
      setLoading(resetWorldSessionLoadingFlags);
    }

    connection.io.on("worldJoined", onWorldJoined);

    return (): void => {
      cancel = true;
      connection.io.off("worldJoined", onWorldJoined);
    };
  }, [connectionRef, setLoading, controlledPlayer]);
}

export { useHandleWorldJoinedEvent, useHandleWorldJoinedEvent as default };
