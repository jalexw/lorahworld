"use client";

import useDebug from "@/hooks/useDebug";
import { useEffect } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";

function useHandlePlayerLeftEvent() {
  const debug = useDebug();
  const connection = useGameConnection();

  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerLeft(username: string): void {
      if (cancel) return;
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
