"use client";

import useGameConnection from "@/game/hooks/useGameConnection";
import useHandleTerrainLoadedEvent from "@/game/hooks/useHandleTerrainLoadedEvent";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import useUsername from "@/hooks/useUsername";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
} from "@lorahworld/common/LorahworldServerConfig";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import {
  type PropsWithChildren,
  type ReactElement,
  useCallback,
  useEffect,
} from "react";

/** Terrain query covering the render distance around a world position */
function queryRangeAroundPosition(
  position: [number, number, number],
): QueryTerrainRequest {
  const chunk = ChunkCoordinates.fromWorldPositionTuple(
    position,
    DefaultChunkSize,
  );
  return {
    type: "queryTerrain",
    ranges: [
      {
        min: [
          chunk.x - DefaultChunkRenderDistance,
          chunk.y - DefaultChunkRenderDistance,
        ],
        max: [
          chunk.x + DefaultChunkRenderDistance,
          chunk.y + DefaultChunkRenderDistance,
        ],
      },
    ],
  };
}

export default function TerrainProvider({
  children,
}: PropsWithChildren): ReactElement {
  useHandleTerrainLoadedEvent();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const username = useUsername();
  const queryTerrain = useCallback(
    (query: QueryTerrainRequest) => {
      connection.queryTerrain(query);
      return;
    },
    [connection.queryTerrain],
  );

  // Initial load: once connected and a spawn location is known, ask for the
  // chunks surrounding the spawn (the server also pushes these on join; this
  // query is the fallback if that broadcast was missed).
  useEffect(() => {
    if (loading.terrain) {
      // terrain watcher is already setup
      return;
    }

    if (loading.spawn && loading.connection) {
      const spawnDetails =
        usePlayerSpawnDetailsStore.getState().player_spawn_details[username];
      queryTerrain(
        queryRangeAroundPosition(spawnDetails?.spawn_location ?? [0, 0, 0]),
      );
      return;
    } else {
      // waiting on spawn location or game connection
      return;
    }
  }, [loading, queryTerrain, username]);

  // Roaming: whenever the local player crosses into a new chunk, request the
  // chunks around their new position so terrain streams in as they explore.
  useEffect(() => {
    let lastChunkId: string | null = null;
    const maybeQueryAroundPosition = (
      position: [number, number, number] | undefined,
    ): void => {
      if (!position) return;
      const chunk = ChunkCoordinates.fromWorldPositionTuple(
        position,
        DefaultChunkSize,
      );
      if (chunk.chunk_id === lastChunkId) return;
      lastChunkId = chunk.chunk_id;
      queryTerrain(queryRangeAroundPosition(position));
    };

    maybeQueryAroundPosition(
      usePlayerMovementsStore.getState().player_positions[username]?.position,
    );
    const unsubscribe = usePlayerMovementsStore.subscribe(
      (store) => store.player_positions[username]?.position,
      maybeQueryAroundPosition,
    );
    return unsubscribe;
  }, [username, queryTerrain]);

  return <>{children}</>;
}
