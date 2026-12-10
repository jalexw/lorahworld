"use client";

// useHandleEntitiesOutOfRangeEvent.ts
//
// Forgets the players and mobs that went out of the local player's range
// (`entitiesOutOfRange`, sent to this client alone): the server says no
// more of where they are until they come back into range. See
// world-session/forget-out-of-range.ts.

import { useEffect } from "react";
import type { AnnounceEntitiesOutOfRangeEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { forgetEntitiesOutOfRange } from "@/game/world-session";

export default function useHandleEntitiesOutOfRangeEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const localUid: string = useActiveUserUid();

  useEffect(() => {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }
    let cancel: boolean = false;

    function onEntitiesOutOfRange(event: AnnounceEntitiesOutOfRangeEvent): void {
      if (cancel) return;
      forgetEntitiesOutOfRange(event, localUid);
    }

    connection.io.on("entitiesOutOfRange", onEntitiesOutOfRange);
    return (): void => {
      cancel = true;
      connection.io.off("entitiesOutOfRange", onEntitiesOutOfRange);
    };
  }, [connectionRef, localUid]);
}
