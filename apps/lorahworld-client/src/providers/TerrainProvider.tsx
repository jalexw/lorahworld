"use client";

import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useHandleTerrainLoadedEvent from "@/game/hooks/useHandleTerrainLoadedEvent";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import useRenderDistanceStore from "@/stores/useRenderDistanceStore";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import { effectiveRenderDistance } from "@/lib/RenderDistance";
import {
  chunkIdFromPair,
  computeMissingChunkRanges,
  type IChunkRangeTuple,
} from "@/lib/ChunkStreaming";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import {
  DefaultChunkRenderDistance,
  DefaultChunkSize,
} from "@lorahworld/common/LorahworldServerConfig";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
} from "react";
import type GameServerConnection from "@/lib/GameServerConnection";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { createIdleCoalescer } from "@/lib/scheduleIdleTask";

/**
 * How many chunks beyond the streamed radius stay loaded before eviction.
 * The buffer means a player pacing along a chunk border does not evict and
 * re-request the same ring of chunks on every step.
 */
const EVICTION_BUFFER_CHUNKS = 2 as const satisfies number;

/** The render distance the client streams at right now. */
function currentRenderDistance(): number {
  return effectiveRenderDistance(
    useRenderDistanceStore.getState().renderDistance,
    useGameServerConfigStore.getState().gameConfig?.client_max_render_distance,
  );
}

/** The radius the server pushes around a player on join/border cross. */
function serverPushRadius(): number {
  return (
    useGameServerConfigStore.getState().gameConfig?.chunk_render_distance ??
    DefaultChunkRenderDistance
  );
}

function isChunkLoaded(chunk_x: number, chunk_y: number): boolean {
  return !!useTerrainStore.getState().loaded_chunks[
    chunkIdFromPair(chunk_x, chunk_y)
  ];
}

/**
 * Ask for the chunks around a position that the client does not already
 * hold. `excludeServerPush` skips the chunks the server is about to push
 * for this same border cross, so the two streaming paths do not double-send:
 * the whole push square on the first look, only the chunks entering range
 * when crossing in from `previousChunk` (the server pushes just those; a
 * chunk missing anywhere else in its square is queried). The initial spawn
 * query keeps it off as a belt-and-braces fallback in case the join push
 * was missed.
 */
function queryMissingChunksAround(
  connection: GameServerConnection,
  world_id: WorldId,
  position: [number, number, number],
  opts: { excludeServerPush: boolean; previousChunk?: readonly [number, number] },
): void {
  const chunk = ChunkCoordinates.fromWorldPositionTuple(
    position,
    DefaultChunkSize,
  );
  const ranges: IChunkRangeTuple[] = computeMissingChunkRanges({
    center: [chunk.x, chunk.y],
    radius: currentRenderDistance(),
    isChunkLoaded,
    exclude: opts.excludeServerPush
      ? {
          center: [chunk.x, chunk.y],
          radius: serverPushRadius(),
          ...(opts.previousChunk ? { previous_center: opts.previousChunk } : {}),
        }
      : undefined,
  });
  const [firstRange, ...restRanges] = ranges;
  if (!firstRange) {
    // Everything within render distance is already loaded or on its way
    return;
  }
  connection.queryTerrain({
    type: "queryTerrain",
    world: world_id,
    ranges: [firstRange, ...restRanges],
  } satisfies QueryTerrainRequest);
}

/** Drop loaded chunks/blocks that fell out of the keep radius. */
function evictAroundPosition(position: [number, number, number]): void {
  const chunk = ChunkCoordinates.fromWorldPositionTuple(
    position,
    DefaultChunkSize,
  );
  const keepRadius =
    Math.max(currentRenderDistance(), serverPushRadius()) +
    EVICTION_BUFFER_CHUNKS;
  useTerrainStore
    .getState()
    .evictTerrainOutsideChunkRadius(chunk.x, chunk.y, keepRadius, DefaultChunkSize);
  useBlocksStore
    .getState()
    .evictBlocksOutsideChunkRadius(chunk.x, chunk.y, keepRadius, DefaultChunkSize);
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
  // Re-arm the streaming effects when the player changes their render
  // distance, so a bigger setting pulls the new outer ring in immediately.
  const renderDistanceSetting = useRenderDistanceStore(
    (store) => store.renderDistance,
  );

  // Initial load: once connected and a spawn location is known, ask for the
  // chunks surrounding the spawn (the server also pushes these on join; this
  // query is the fallback if that broadcast was missed, and it covers the
  // ring beyond the server's push radius when the player's render distance
  // is larger).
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
      queryMissingChunksAround(
        connection,
        world_id,
        spawnDetails?.spawn_location ?? [0, 0, 0],
        { excludeServerPush: false },
      );
      return;
    } else {
      // waiting on spawn location or game connection
      return;
    }
  }, [loading, uid, world_id, renderDistanceSetting]);

  // Roaming: whenever the local player crosses into a new chunk, request the
  // missing chunks around their new position (the server pushes the inner
  // square itself) and drop chunks that fell out of the keep radius.
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;

    let lastChunkId: string | null = null;
    let lastChunk: readonly [number, number] | undefined = undefined;
    // Eviction walks every loaded block and terrain piece, and nothing is
    // waiting on it: run it when the main thread is idle rather than in the
    // same beat as the border crossing's streaming, and fold consecutive
    // crossings into one pass around wherever the player is by then.
    const eviction = createIdleCoalescer((): void => {
      const position =
        usePlayerMovementsStore.getState().player_positions[uid]?.position;
      if (position) {
        measurePerf("terrain.evict", (): void => evictAroundPosition(position));
      }
    }, 2_000);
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
      const previousChunk = lastChunk;
      lastChunk = [chunk.x, chunk.y];
      measurePerf("terrain.queryMissing", (): void =>
        queryMissingChunksAround(connection, world_id, position, {
          excludeServerPush: true,
          ...(previousChunk ? { previousChunk } : {}),
        }),
      );
      eviction.request();
    };

    maybeQueryAroundPosition(
      usePlayerMovementsStore.getState().player_positions[uid]?.position,
    );
    const unsubscribe = usePlayerMovementsStore.subscribe(
      (store) => store.player_positions[uid]?.position,
      maybeQueryAroundPosition,
    );
    return (): void => {
      unsubscribe();
      eviction.cancel();
    };
  }, [uid, world_id, renderDistanceSetting]);

  return <>{children}</>;
}
