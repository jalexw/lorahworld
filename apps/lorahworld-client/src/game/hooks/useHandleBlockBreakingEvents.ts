"use client";

import { useEffect } from "react";
import type {
  AnnounceBlockBreakingStartedEvent,
  AnnounceBlockBreakingStoppedEvent,
  AnnounceBlockBrokenEvent,
  PlayerLeftEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useBlockBreakingStore from "@/stores/useBlockBreakingStore";

/**
 * Keeps the block breaking store in step with the world: other players'
 * blockBreakingStarted / blockBreakingStopped events start and clear their
 * cracks (paced by the break time the server announces), a blockBroken
 * clears everyone's cracks on that block, and a departing player takes
 * theirs with them. The local player's own entry is written by the mining
 * controls the instant they press the button — earlier and more precisely
 * than the server's echo — so their own start/stop events are ignored here.
 */
export default function useHandleBlockBreakingEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const localUid: string = useActiveUserUid();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onBlockBreakingStarted(
      event: AnnounceBlockBreakingStartedEvent,
    ): void {
      if (cancel || event.by_uid === localUid) return;
      useBlockBreakingStore
        .getState()
        .startBreaking(
          event.by_uid,
          event.position,
          event.duration_seconds * 1000,
        );
    }

    function onBlockBreakingStopped(
      event: AnnounceBlockBreakingStoppedEvent,
    ): void {
      if (cancel || event.by_uid === localUid) return;
      useBlockBreakingStore.getState().stopBreaking(event.by_uid);
    }

    function onBlockBroken(event: AnnounceBlockBrokenEvent): void {
      if (cancel) return;
      useBlockBreakingStore.getState().clearBreakingAtCell(event.position);
    }

    function onPlayerLeft(event: PlayerLeftEvent): void {
      if (cancel) return;
      useBlockBreakingStore.getState().stopBreaking(event.uid);
    }

    connection.io.on("blockBreakingStarted", onBlockBreakingStarted);
    connection.io.on("blockBreakingStopped", onBlockBreakingStopped);
    connection.io.on("blockBroken", onBlockBroken);
    connection.io.on("playerLeft", onPlayerLeft);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("blockBreakingStarted", onBlockBreakingStarted);
      connection.io.off("blockBreakingStopped", onBlockBreakingStopped);
      connection.io.off("blockBroken", onBlockBroken);
      connection.io.off("playerLeft", onPlayerLeft);
      // Whatever was mid-break when this world's session ends is stale
      useBlockBreakingStore.getState().clearAll();
    };
  }, [connectionRef, localUid]);
}
