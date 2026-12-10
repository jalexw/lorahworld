"use client";

import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { getGameModeDefinition } from "@lorahworld/common/GameModes";
import { useEffect } from "react";
import useDebug from "@/hooks/useDebug";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";

export default function useHandlePlayerStateUpdatedEvent() {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  // The action only: the store itself changes with every broadcast.
  const setPlayerState = usePlayerStatesStore((store) => store.setPlayerState);
  const localUid: string = useActiveUserUid();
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

      const { type: _type, uid, ...playerState } = playerStateUpdatedEvent;
      setPlayerState(uid, playerState);
      // Another player nobody may see (a spectator) is nowhere as far as
      // this client knows: the server stops saying where they are, so
      // forget the last spot rather than leave them standing frozen on it
      // (their character, the birds they scare, the ripples they make)
      if (
        uid !== localUid &&
        !getGameModeDefinition(playerState.game_mode).visible &&
        usePlayerMovementsStore.getState().player_positions[uid]
      ) {
        usePlayerMovementsStore.getState().clearPlayerMovement(uid);
      }
    }

    connection.io.on("playerStateUpdated", onPlayerStateUpdated);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerStateUpdated", onPlayerStateUpdated);
    };
    return unsubscribe;
  }, [debug, setPlayerState, localUid]);
}
