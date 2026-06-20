"use client";

import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useHandleTerrainLoadedEvent from "@/game/hooks/useHandleTerrainLoadedEvent";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
} from "@lorahworld/common/LorahworldServerConfig";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import { DEFAULT_WORLD_ID, type WorldId } from "@lorahworld/common/WorldDefinition";
import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
} from "react";
import type GameServerConnection from "@/lib/GameServerConnection";

/** Terrain query covering the render distance around a world position */
function queryRangeAroundPosition(
  world_id: WorldId,
  position: [number, number, number],
): QueryTerrainRequest {
  const chunk = ChunkCoordinates.fromWorldPositionTuple(
    position,
    DefaultChunkSize,
  );
  return {
    type: "queryTerrain",
    world: world_id,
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
  } satisfies QueryTerrainRequest;
}

export interface TerrainProviderProps extends PropsWithChildren {
  world_id: WorldId;
}

export default function TerrainProvider({
  world_id,
  children,
}: TerrainProviderProps): ReactElement {
  useHandleTerrainLoadedEvent();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const uid = useActiveUserUid();

  // Initial load: once connected and a spawn location is known, ask for the
  // chunks surrounding the spawn (the server also pushes these on join; this
  // query is the fallback if that broadcast was missed).
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection: GameServerConnection = connectionRef.current;

    if (loading.terrain) {
      // terrain watcher is already setup
      return;
    }

    if (loading.spawn && loading.connection) {
      const spawnDetails =
        usePlayerSpawnDetailsStore.getState().player_spawn_details[uid];
      connection.queryTerrain(
        queryRangeAroundPosition(world_id, spawnDetails?.spawn_location ?? [0, 0, 0]),
      );
      return;
    } else {
      // waiting on spawn location or game connection
      return;
    }
  }, [loading, uid]);

  // Roaming: whenever the local player crosses into a new chunk, request the
  // chunks around their new position so terrain streams in as they explore.
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;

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
      connection.queryTerrain(queryRangeAroundPosition(world_id, position));
    };

    maybeQueryAroundPosition(
      usePlayerMovementsStore.getState().player_positions[uid]?.position,
    );
    const unsubscribe = usePlayerMovementsStore.subscribe(
      (store) => store.player_positions[uid]?.position,
      maybeQueryAroundPosition,
    );
    return unsubscribe;
  }, [uid]);

  return <>{children}</>;
}
