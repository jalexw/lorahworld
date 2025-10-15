"use client";

import { useEffect } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import type { AnnouncePlayerJoinedEvent } from "@lorahworld/common/JoinGameRequest";
import useDebug from "@/hooks/useDebug";
import usePlayerStore from "@/stores/usePlayerStore";
import useUsername from "@/hooks/useUsername";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import { PlayerMovementEvent } from "@lorahworld/common/player";

function useHandleOnPlayerMovedEvent(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const username = useUsername();
  const {
    updateLocalPlayerMovement,
    updateLocalPlayerAnimation,
    updateRemotePlayer,
  } = usePlayerStore();
  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerMove(playerMoveEvent: PlayerMovementEvent) {
      if (cancel) return;
      if (playerMoveEvent.username === username) {
        updateLocalPlayerMovement(
          playerMoveEvent.position,
          playerMoveEvent.velocity,
        );
        // updateLocalPlayerAnimation(playerMoveEvent.animation);
        return;
      } else {
        if (debug) {
          console.log(
            "[onPlayerMove] Another player has moved: ",
            playerMoveEvent.username,
          );
        }
        updateRemotePlayer(playerMoveEvent.username, {
          position: playerMoveEvent.position,
          velocity: playerMoveEvent.velocity,
          isMoving: false,
          currentAnimation: "idle",
        });
      }
    }

    connection.io.on("playerMoved", onPlayerMove);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerMoved", onPlayerMove);
    };
    return unsubscribe;
  }, [connection, debug, username, loading.spawn, setLoading]);
}

export { useHandleOnPlayerMovedEvent, useHandleOnPlayerMovedEvent as default };
