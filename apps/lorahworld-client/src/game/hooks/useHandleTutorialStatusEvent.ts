"use client";

import { useEffect } from "react";
import type { AnnounceTutorialStatusEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useTutorialStatusStore from "@/stores/useTutorialStatusStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";

/**
 * Keeps the tutorial status store current from `tutorialStatus` events. An
 * event naming a world other than the one this client joined (the tail of
 * the tutorial just left through its rift, still in flight) is ignored.
 */
export default function useHandleTutorialStatusEvent(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onTutorialStatus(event: AnnounceTutorialStatusEvent): void {
      if (cancel) return;
      if (useJoinedWorldStore.getState().world !== event.world) {
        return;
      }
      useTutorialStatusStore.getState().setTutorialStatus(event);
    }

    connection.io.on("tutorialStatus", onTutorialStatus);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("tutorialStatus", onTutorialStatus);
    };
  }, [connectionRef]);
}
