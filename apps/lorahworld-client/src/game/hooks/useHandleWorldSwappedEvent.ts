"use client";

// useHandleWorldSwappedEvent.ts
//
// Handles the server moving this player into another world — an admin's
// /world command, or stepping into a portal block. The server has already
// recorded where this player's next join should land, so the client's job is
// the same "rejoin in place" dance the worldDeleted `world` destination
// uses: clear the world-scoped stores (the old world's terrain, blocks, mobs
// and players must not bleed into the new one) and bump the rejoin
// generation the play page keys its provider subtree on. The remount runs
// the normal leave cleanup and joins from scratch, and that join is routed
// into the destination world.
//
// The old world keeps broadcasting to this player until the server handles
// the leave the remount sends, so more of it arrives after this clear; the
// destination's `worldJoined` (useHandleWorldJoinedEvent) is what finally
// wipes that tail.

import { useEffect } from "react";
import { useToast } from "@schemavaults/ui";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import useWorldRejoinStore from "@/stores/useWorldRejoinStore";
import { clearWorldScopedStores } from "@/game/world-session";
import type { AnnounceWorldSwappedEvent } from "@lorahworld/common/SocketEvents";

function useHandleWorldSwappedEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onWorldSwapped(event: AnnounceWorldSwappedEvent): void {
      if (cancel) {
        return;
      }
      console.log(
        `Swapping from world '${event.from_world}' to world '${event.world}': ${event.reason}`,
      );
      clearWorldScopedStores();
      toast({
        title: `Traveling to world '${event.world}'`,
        description: event.reason,
      });
      useWorldRejoinStore.getState().requestWorldRejoin();
    }

    connection.io.on("worldSwapped", onWorldSwapped);

    return (): void => {
      cancel = true;
      connection.io.off("worldSwapped", onWorldSwapped);
    };
  }, [connectionRef, toast]);
}

export { useHandleWorldSwappedEvent, useHandleWorldSwappedEvent as default };
