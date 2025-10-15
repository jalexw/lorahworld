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
import usePlayerSpawnLocationsStore from "@/stores/usePlayerSpawnLocationsStore";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

function useHandleOnPlayerJoinEvent(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const username: string = useUsername();
  const { setPlayerAppearance } = usePlayerAppearancesStore();
  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerJoin(playerJoinEvent: AnnouncePlayerJoinedEvent) {
      if (cancel) return;
      if (playerJoinEvent.type !== "playerJoined") {
        throw new TypeError(
          "Expected event 'type' to be 'playerJoined' for this handler!",
        );
      }
      setPlayerAppearance(
        playerJoinEvent.username,
        playerJoinEvent.appearance satisfies PlayerAppearanceDefinition,
      );
      if (!loading.join) {
        setLoading((loadState) => ({ ...loadState, join: true }));
      }
    }

    connection.io.on("playerJoined", onPlayerJoin);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerJoined", onPlayerJoin);
    };
    return unsubscribe;
  }, [connection, debug, username, loading.spawn, loading.join, setLoading]);
}

export { useHandleOnPlayerJoinEvent, useHandleOnPlayerJoinEvent as default };
