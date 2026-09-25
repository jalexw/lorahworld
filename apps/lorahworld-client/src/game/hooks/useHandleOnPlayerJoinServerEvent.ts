"use client";

import { useEffect } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import type {
  AnnouncePlayerJoinedServerEvent,
  AnnouncePlayerJoinedWorldEvent,
} from "@lorahworld/common/SocketEvents";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import usePlayerCharacterNamesStore from "@/stores/usePlayerCharacterNamesStore";

function useHandleOnPlayerJoinServerEvent(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const setPlayerAppearance = usePlayerAppearancesStore(
    (store) => store.setPlayerAppearance,
  );
  const setPlayerCharacterName = usePlayerCharacterNamesStore(
    (store) => store.setPlayerCharacterName,
  );
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function recordPlayerDetails(
      uid: string,
      character_name: string | undefined,
      appearance: PlayerAppearanceDefinition | undefined,
    ): void {
      if (character_name) {
        setPlayerCharacterName(uid, character_name);
      }

      if (appearance) {
        setPlayerAppearance(uid, appearance);
      }

      if (!loading.join) {
        setLoading((loadState) => ({ ...loadState, join: true }));
      }
    }

    function onPlayerJoinServer(
      playerJoinEvent: AnnouncePlayerJoinedServerEvent,
    ): void {
      if (playerJoinEvent.type !== "playerJoinedServer") {
        throw new TypeError(
          "Expected event 'type' to be 'playerJoinedServer' for this handler!",
        );
      }
      if (cancel) return;
      recordPlayerDetails(
        playerJoinEvent.uid,
        playerJoinEvent.character_name,
        playerJoinEvent.appearance,
      );
    }

    function onPlayerJoinWorld(
      playerJoinEvent: AnnouncePlayerJoinedWorldEvent,
    ): void {
      if (playerJoinEvent.type !== "playerJoinedWorld") {
        throw new TypeError(
          "Expected event 'type' to be 'playerJoinedWorld' for this handler!",
        );
      }
      if (cancel) return;
      recordPlayerDetails(
        playerJoinEvent.uid,
        playerJoinEvent.character_name,
        playerJoinEvent.appearance,
      );
    }

    connection.io.on("playerJoinedServer", onPlayerJoinServer);
    connection.io.on("playerJoinedWorld", onPlayerJoinWorld);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerJoinedServer", onPlayerJoinServer);
      connection.io.off("playerJoinedWorld", onPlayerJoinWorld);
    };
    return unsubscribe;
  }, [debug, loading.spawn, loading.join, setLoading]);
}

export { useHandleOnPlayerJoinServerEvent, useHandleOnPlayerJoinServerEvent as default };
