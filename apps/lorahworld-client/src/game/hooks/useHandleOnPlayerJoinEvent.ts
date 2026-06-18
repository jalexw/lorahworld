"use client";

import { useEffect } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import type { AnnouncePlayerJoinedServerEvent } from "@lorahworld/common/SocketEvents";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import usePlayerUsernamesStore from "@/stores/usePlayerUsernamesStore";

function useHandleOnPlayerJoinEvent(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const { setPlayerAppearance } = usePlayerAppearancesStore();
  const { setPlayerUsername } = usePlayerUsernamesStore();
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onPlayerJoin(playerJoinEvent: AnnouncePlayerJoinedServerEvent) {
      if (playerJoinEvent.type !== "playerJoined") {
        throw new TypeError(
          "Expected event 'type' to be 'playerJoined' for this handler!",
        );
      }
      if (cancel) return;

      if (playerJoinEvent.username) {
        setPlayerUsername(
          playerJoinEvent.uid,
          playerJoinEvent.username
        );
      }

      if (playerJoinEvent.appearance) {
        setPlayerAppearance(
          playerJoinEvent.uid,
          playerJoinEvent.appearance satisfies PlayerAppearanceDefinition,
        );
      }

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
  }, [debug, loading.spawn, loading.join, setLoading]);
}

export { useHandleOnPlayerJoinEvent, useHandleOnPlayerJoinEvent as default };
