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
import usePhysicsEngine from "@/hooks/usePhysicsEngine";

const DEBUG_HANDLE_PLAYER_MOVE_EVENT = false as const satisfies boolean;

function useHandleOnPlayerMovedEvent(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const username = useUsername();
  const { setPlayerMovement } = usePlayerMovementsStore();
  const physicsEngine = usePhysicsEngine();

  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerMove(playerMoveEvent: PlayerMovementEvent) {
      if (cancel) return;

      if (debug && DEBUG_HANDLE_PLAYER_MOVE_EVENT) {
        console.log("Received player movement event: ", playerMoveEvent);
      }

      if (playerMoveEvent.username === username) {
        // Local player: reconcile with server state
        if (!physicsEngine.hasPlayer(username)) {
          physicsEngine.addPlayer(
            username,
            playerMoveEvent.position,
            playerMoveEvent.velocity,
          );
        }
        physicsEngine.reconcile(
          username,
          playerMoveEvent.position,
          playerMoveEvent.velocity,
          playerMoveEvent.last_input_sequence,
        );
      }

      // Always update the store (used for remote player rendering and as fallback)
      setPlayerMovement(
        playerMoveEvent.username,
        playerMoveEvent.server_tick,
        playerMoveEvent.server_timestamp,
        playerMoveEvent.position,
        playerMoveEvent.velocity,
        playerMoveEvent.last_input_sequence,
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
    physicsEngine,
  ]);
}

export { useHandleOnPlayerMovedEvent, useHandleOnPlayerMovedEvent as default };
