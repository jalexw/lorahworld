"use client";

import { useEffect } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import useDebug from "@/hooks/useDebug";
import useUsername from "@/hooks/useUsername";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";

function useHandleOnPlayerMovedEvent(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const username = useUsername();
  const { setPlayerMovement } = usePlayerMovementsStore();
  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerMove(playerMoveEvent: PlayerMovementEvent) {
      if (cancel) return;
      setPlayerMovement(
        playerMoveEvent.username,
        playerMoveEvent.server_tick,
        playerMoveEvent.position,
        playerMoveEvent.velocity,
      );
    }

    connection.io.on("playerMoved", onPlayerMove);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerMoved", onPlayerMove);
    };
    return unsubscribe;
  }, [
    connection,
    debug,
    username,
    loading.spawn,
    setLoading,
    setPlayerMovement,
  ]);
}

export { useHandleOnPlayerMovedEvent, useHandleOnPlayerMovedEvent as default };
