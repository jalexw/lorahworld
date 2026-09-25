"use client";

import { useEffect } from "react";
import useDebug from "@/hooks/useDebug";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import type {
  OnLoadTerrainEvent,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  useGameLoadingState,
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { chunkIdFromPair } from "@/lib/ChunkStreaming";
import { blockCellChunkId } from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import { measurePerf } from "@/game/perf/frame-profiler-instance";

export default function useHandleTerrainLoadedEvent(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const dispatchLoading = useGameLoadingStateDispatch();
  const saveTerrainDefinitions = useTerrainStore(
    (store) => store.saveTerrainDefinitions,
  );
  const markChunksLoaded = useTerrainStore((store) => store.markChunksLoaded);
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onTerrainLoaded(terrainLoadedEvent: OnLoadTerrainEvent): void {
      if (cancel) return;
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

      // Deduplicate against chunks already loaded: the server re-streams the
      // whole square around a player on every chunk border cross, but loaded
      // chunks stay current through the live blockPlaced/blockBroken events,
      // so re-applying their payload would only churn rendering and physics.
      const terrainState = useTerrainStore.getState();
      const loaded = terrainState.loaded_chunks;
      // Terrain definitions are immutable once generated: skipping known ids
      // preserves the map's identity when nothing new arrived.
      const newTerrain = terrain_definitions.filter(
        (terrain) => !terrainState.terrain_map[terrain.id],
      );
      // A block belongs to exactly one chunk; blocks of loaded chunks are
      // already current (or have a local edit in flight, which saveBlocks
      // respects).
      const newBlocks = blocks.filter(
        (block) =>
          !loaded[
            blockCellChunkId(block.position[0], block.position[2], DefaultChunkSize)
          ],
      );

      measurePerf("terrain.save", (): void => saveTerrainDefinitions(newTerrain));
      if (newBlocks.length > 0) {
        measurePerf("blocks.save", (): void =>
          useBlocksStore.getState().saveBlocks(newBlocks),
        );
      }
      const payloadChunks = terrainLoadedEvent.chunks ?? [];
      if (payloadChunks.length > 0) {
        markChunksLoaded(
          payloadChunks.map(([x, y]) => chunkIdFromPair(x, y)),
        );
      }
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
