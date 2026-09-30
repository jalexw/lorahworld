"use client";

import { useEffect } from "react";
import type {
  AnnounceBlockBrokenEvent,
  AnnounceBlockPlacedEvent,
  AnnounceBlockUpdatedEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useBlocksStore from "@/stores/useBlocksStore";

/**
 * How often optimistic block edits are checked for expiry. Coarse on purpose:
 * a rollback is the rare failure path (the server refused or never received
 * the edit), so sub-second precision buys nothing.
 */
const PENDING_EDIT_SWEEP_INTERVAL_MS = 1_000 as const satisfies number;

/**
 * Applies blockPlaced / blockBroken events (players building anywhere in the
 * world) and blockUpdated events (crops growing, hives filling or being
 * harvested) to the client's block store. For the local player these confirm the
 * optimistic edit already showing; a periodic sweep rolls back optimistic
 * edits whose confirmation never arrived. The initial per-chunk block
 * payloads arrive with the terrain instead (see useHandleTerrainLoadedEvent).
 */
export default function useHandleBlockUpdateEvents(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onBlockPlaced(event: AnnounceBlockPlacedEvent): void {
      if (cancel) return;
      useBlocksStore.getState().applyBlockPlaced(event.block);
    }

    function onBlockBroken(event: AnnounceBlockBrokenEvent): void {
      if (cancel) return;
      useBlocksStore.getState().applyBlockBroken(event.position);
    }

    function onBlockUpdated(event: AnnounceBlockUpdatedEvent): void {
      if (cancel) return;
      useBlocksStore.getState().applyBlockUpdated(event.block);
    }

    connection.io.on("blockPlaced", onBlockPlaced);
    connection.io.on("blockBroken", onBlockBroken);
    connection.io.on("blockUpdated", onBlockUpdated);

    const sweep = setInterval((): void => {
      useBlocksStore.getState().rollbackExpiredBlockEdits();
    }, PENDING_EDIT_SWEEP_INTERVAL_MS);

    return function unsubscribe(): void {
      cancel = true;
      clearInterval(sweep);
      connection.io.off("blockPlaced", onBlockPlaced);
      connection.io.off("blockBroken", onBlockBroken);
      connection.io.off("blockUpdated", onBlockUpdated);
    };
  }, [connectionRef]);
}
