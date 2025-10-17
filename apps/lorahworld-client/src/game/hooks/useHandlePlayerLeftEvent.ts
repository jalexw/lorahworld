"use client";

import useDebug from "@/hooks/useDebug";
import { useEffect } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import { PlayerLeftEvent } from "@lorahworld/common/SocketEvents";

function useHandlePlayerLeftEvent() {
  const debug = useDebug();
  const connection = useGameConnection();

  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerLeft(event: PlayerLeftEvent): void {
      if (cancel) return;

      const { type, username } = event;
      if (type !== "playerLeft") {
        throw new TypeError(
          "onPlayerLeft handler triggered without event 'type' set to 'playerLeft'!",
        );
      }
      if (typeof username !== "string") {
        throw new TypeError("Expected 'username' to be a string!");
      }
      if (debug) {
        console.log("Player left:", username);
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
  }, [connection]);
}

export { useHandlePlayerLeftEvent, useHandlePlayerLeftEvent as default };
