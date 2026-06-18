"use client";

import useDebug from "@/hooks/useDebug";
import { useEffect } from "react";
import {useGameServerConnectionRef} from "@/game/hooks/useGameServerConnectionRef";
import { PlayerLeftEvent } from "@lorahworld/common/SocketEvents";

function useHandlePlayerLeftEvent() {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();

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
      console.warn("Todo: cleanup logic when player leaves the game");
      // removeRemotePlayer(username);
    }

    connection.io.on("playerLeft", onPlayerLeft);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("playerLeft", onPlayerLeft);
    };
    return unsubscribe;
  }, []);
}

export { useHandlePlayerLeftEvent, useHandlePlayerLeftEvent as default };
