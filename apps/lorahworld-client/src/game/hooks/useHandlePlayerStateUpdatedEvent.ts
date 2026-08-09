"use client";

import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { useEffect } from "react";
import useDebug from "@/hooks/useDebug";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";

export default function useHandlePlayerStateUpdatedEvent() {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const { setPlayerState } = usePlayerStatesStore();
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onPlayerStateUpdated(
      playerStateUpdatedEvent: PlayerStateUpdatedEvent,
    ) {
      if (cancel) return;
      if (playerStateUpdatedEvent.type !== "playerStateUpdated") {
        throw new TypeError(
          "onPlayerStateUpdate handler triggered with 'type' not equal to 'playerStateUpdated'!",
          { cause: playerStateUpdatedEvent.type }
        );
      }

      setPlayerState(
        playerStateUpdatedEvent.uid,
        playerStateUpdatedEvent.server_tick,
        playerStateUpdatedEvent.health,
        playerStateUpdatedEvent.mana,
      );
    }

    connection.io.on("playerStateUpdated", onPlayerStateUpdated);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerStateUpdated", onPlayerStateUpdated);
    };
    return unsubscribe;
  }, [debug, setPlayerState]);
}
