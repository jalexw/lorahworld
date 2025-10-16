"use client";

import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { useEffect } from "react";
import useUsername from "@/hooks/useUsername";
import useDebug from "@/hooks/useDebug";
import useGameConnection from "@/game/hooks/useGameConnection";

export default function useHandlePlayerStateUpdatedEvent() {
  const debug = useDebug();
  const connection = useGameConnection();
  const username = useUsername();
  const { setPlayerState } = usePlayerStatesStore();
  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerStateUpdated(
      playerStateUpdatedEvent: PlayerStateUpdatedEvent,
    ) {
      if (cancel) return;
      if (playerStateUpdatedEvent.type !== "playerStateUpdated") {
        throw new TypeError(
          "onPlayerStateUpdate handler triggered with 'type' not equal to 'playerStateUpdated'!",
        );
      }

      setPlayerState(
        playerStateUpdatedEvent.username,
        playerStateUpdatedEvent.server_tick,
        playerStateUpdatedEvent.health,
      );
    }

    connection.io.on("playerStateUpdated", onPlayerStateUpdated);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerStateUpdated", onPlayerStateUpdated);
    };
    return unsubscribe;
  }, [connection, debug, username, setPlayerState]);
}
