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
import useUserId from "@/hooks/useActiveUserUid";

const DEBUG_HANDLE_PLAYER_MOVE_EVENT = false as const satisfies boolean;

function useHandleOnPlayerMovedEvent(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const uid: string = useUserId()
  const { setPlayerMovement } = usePlayerMovementsStore();
  const physicsEngine = usePhysicsEngine();

  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerMove(playerMoveEvent: PlayerMovementEvent) {
      if (cancel) return;

      if (debug && DEBUG_HANDLE_PLAYER_MOVE_EVENT) {
        console.log("Received player movement event: ", playerMoveEvent);
      }

      if (playerMoveEvent.uid === uid) {
        // Local player: reconcile with server state
        if (!physicsEngine.hasPlayer(uid)) {
          physicsEngine.addPlayer(
            uid,
            playerMoveEvent.position,
            playerMoveEvent.velocity,
          );
        }
        physicsEngine.reconcile(
          uid,
          playerMoveEvent.position,
          playerMoveEvent.velocity,
          playerMoveEvent.last_input_sequence,
        );
      }

      // Always update the store (used for remote player rendering and as fallback)
      setPlayerMovement(
        playerMoveEvent.uid,
        playerMoveEvent.server_tick,
        playerMoveEvent.server_timestamp,
        playerMoveEvent.world,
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
    uid,
    loading.spawn,
    setLoading,
    setPlayerMovement,
    physicsEngine,
  ]);
}

export { useHandleOnPlayerMovedEvent, useHandleOnPlayerMovedEvent as default };
