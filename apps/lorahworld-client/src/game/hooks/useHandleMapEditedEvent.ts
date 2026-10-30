"use client";

import { useEffect } from "react";
import {
  unpackMapEditedEvent,
  type IPackedMapEditedEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useBlocksStore from "@/stores/useBlocksStore";
import useTerrainStore from "@/stores/useTerrainStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { planMapEditApplication } from "@/game/map-editor/map-edit-application";

/**
 * Applies `mapEdited` events — a map editor's prefab set down or stroke of
 * the terrain brush, anywhere in the world — to this client's stores: the
 * reshaped terrain tiles it holds swapped in (the renderer re-merges their
 * regions and the prediction's collision re-indexes them), the cells in the
 * chunks it holds emptied and built in as one change, and the chunks whose
 * ground moved drawn afresh so their ground cover sits on the new ground.
 */
export default function useHandleMapEditedEvent(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onMapEdited(payload: IPackedMapEditedEvent): void {
      if (cancel) return;
      measurePerf("mapEdited.apply", (): void => {
        const event = unpackMapEditedEvent(payload);
        const { loaded_chunks, replaceTerrainDefinitions } = useTerrainStore.getState();
        const plan = planMapEditApplication(event, (chunk_id) => loaded_chunks[chunk_id] === true);
        // Terrain first, so the blocks redrawn below lift onto the new ground
        replaceTerrainDefinitions(plan.terrain);
        const blocks = useBlocksStore.getState();
        blocks.applyMapEdit(plan.broken, plan.placed);
        blocks.refreshChunks(plan.reshaped_chunks);
      });
    }

    connection.io.on("mapEdited", onMapEdited);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("mapEdited", onMapEdited);
    };
  }, [connectionRef]);
}
