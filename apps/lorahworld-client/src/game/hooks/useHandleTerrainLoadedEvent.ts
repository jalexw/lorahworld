"use client";

import { useEffect } from "react";
import useDebug from "@/hooks/useDebug";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import {
  unpackTerrainPayload,
  type IPackedTerrainPayload,
  type OnLoadTerrainEvent,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  useGameLoadingState,
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import { applyTerrainChunkPayload } from "@/game/world-session";
import { measurePerf } from "@/game/perf/frame-profiler-instance";

/**
 * The event a terrainLoaded payload carries: servers pack it (blocks,
 * heights and chunks as binary attachments); an older server's arrives as
 * the plain event.
 */
function terrainLoadedEventOf(
  payload: IPackedTerrainPayload | OnLoadTerrainEvent,
): OnLoadTerrainEvent {
  if (payload.type === "onLoadTerrainPacked") {
    return measurePerf("terrain.unpack", () => unpackTerrainPayload(payload));
  }
  return payload;
}

export default function useHandleTerrainLoadedEvent(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const dispatchLoading = useGameLoadingStateDispatch();
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onTerrainLoaded(payload: IPackedTerrainPayload): void {
      if (cancel) return;
      const terrainLoadedEvent: OnLoadTerrainEvent = terrainLoadedEventOf(
        payload as IPackedTerrainPayload | OnLoadTerrainEvent,
      );
      if (terrainLoadedEvent.type !== "onLoadTerrain") {
        throw new TypeError(
          "onTerrainLoaded handler triggered for event with type !== 'onLoadTerrain'!",
        );
      }
      if (!Array.isArray(terrainLoadedEvent.terrain)) {
        throw new TypeError(
          "Expected a 'terrain' definition list within event data!",
        );
      }
      const terrain_definitions: readonly TerrainDefinition[] =
        terrainLoadedEvent.terrain;
      // Chunk payloads carry the chunk's voxel blocks alongside its terrain
      // (older server payloads may omit the field entirely).
      const blocks = terrainLoadedEvent.blocks ?? [];

      if (terrain_definitions.length < 1 && blocks.length < 1) {
        throw new TypeError(
          "Expected terrain/blocks within terrainLoaded event to be non-empty!",
        );
      }
      for (const terrain of terrain_definitions) {
        if (terrain.type !== "terrain") {
          throw new TypeError(
            "Expected terrain definition to have 'type' set to 'terrain'",
          );
        }
        if (debug) {
          console.log(
            "[onTerrainLoaded] Loaded terrain from game server: ",
            terrain,
          );
        }
      }

      // Deduplicated against what the client already holds
      applyTerrainChunkPayload(terrainLoadedEvent);
      if (terrain_definitions.length > 0 && !loading.terrain) {
        dispatchLoading((loadState) => ({ ...loadState, terrain: true }));
      }
    }

    connection.io.on("terrainLoaded", onTerrainLoaded);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("terrainLoaded", onTerrainLoaded);
    };
    return unsubscribe;
  }, [debug, loading.terrain, dispatchLoading]);
}
