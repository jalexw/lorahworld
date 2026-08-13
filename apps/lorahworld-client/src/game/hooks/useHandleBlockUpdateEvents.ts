"use client";

import { useEffect } from "react";
import type {
  AnnounceBlockBrokenEvent,
  AnnounceBlockPlacedEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useBlocksStore from "@/stores/useBlocksStore";

/**
 * Applies blockPlaced / blockBroken events (players building anywhere in the
 * world) to the client's block store. The initial per-chunk block payloads
 * arrive with the terrain instead (see useHandleTerrainLoadedEvent).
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
      useBlocksStore.getState().saveBlocks([event.block]);
    }

    function onBlockBroken(event: AnnounceBlockBrokenEvent): void {
      if (cancel) return;
      useBlocksStore.getState().removeBlock(event.position);
    }

    connection.io.on("blockPlaced", onBlockPlaced);
    connection.io.on("blockBroken", onBlockBroken);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("blockPlaced", onBlockPlaced);
      connection.io.off("blockBroken", onBlockBroken);
    };
  }, [connectionRef]);
}
