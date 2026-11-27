"use client";

import useDebug from "@/hooks/useDebug";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { useEffect } from "react";
import {useGameServerConnectionRef} from "@/game/hooks/useGameServerConnectionRef";
import { PlayerLeftEvent } from "@lorahworld/common/SocketEvents";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import useEquipmentStore from "@/stores/useEquipmentStore";
import usePlayerHeldItemsStore from "@/stores/usePlayerHeldItemsStore";
import usePlayerCharacterNamesStore from "@/stores/usePlayerCharacterNamesStore";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";

function useHandlePlayerLeftEvent() {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const localUid: string = useActiveUserUid();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onPlayerLeft(event: PlayerLeftEvent): void {
      if (cancel) return;

      const { type, uid } = event;
      if (type !== "playerLeft") {
        throw new TypeError(
          "onPlayerLeft handler triggered without event 'type' set to 'playerLeft'!",
        );
      }
      if (typeof uid !== "string") {
        throw new TypeError("Expected 'uid' to be a string!");
      }
      if (debug) {
        console.log("Player left with uid:", uid);
      }

      // The controlled player's own leave is handled by the game teardown
      // (their movement is cleared when the play page unmounts).
      if (uid === localUid) {
        return;
      }

      // Dropping the movement entry is what despawns the remote player's
      // model (MultiPlayerRenderer renders one character per movement entry);
      // the rest keeps the per-player stores from accumulating ghosts.
      usePlayerMovementsStore.getState().clearPlayerMovement(uid);
      usePlayerStatesStore.getState().clearPlayerState(uid);
      usePlayerAppearancesStore.getState().removePlayerAppearance(uid);
      useEquipmentStore.getState().removePlayerEquipment(uid);
      usePlayerHeldItemsStore.getState().removePlayerHeldItem(uid);
      usePlayerCharacterNamesStore.getState().removePlayerCharacterName(uid);
      usePlayerEmotesStore.getState().stopEmote(uid);
    }

    connection.io.on("playerLeft", onPlayerLeft);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("playerLeft", onPlayerLeft);
    };
    return unsubscribe;
  }, [debug, localUid]);
}

export { useHandlePlayerLeftEvent, useHandlePlayerLeftEvent as default };
