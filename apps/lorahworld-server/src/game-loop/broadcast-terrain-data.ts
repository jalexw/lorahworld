import type { TerrainDefinition } from "@lorahworld/common/world/Terrain";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import ChunkCoordinates from "@lorahworld/common/world/ChunkCoordinates";
import type {
  ILorahworldServerGameState,
  LorahworldServerGameStateBuilder,
} from "@lorahworld/common/GameState";
import TerrainMap from "@lorahworld/common/world/TerrainMap";
import loadUserChunk from "./load-user-chunk";
import { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";

export interface IBroadcastTerrainDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  terrain: readonly TerrainDefinition[];
}

function broadcastTerrainData({
  broadcaster,
  terrain,
}: IBroadcastTerrainDataInputs): void {
  broadcaster.terrainLoaded({
    type: "onLoadTerrain",
    terrain,
  });
  return;
}

export interface IBroadcastChunkTerrainsDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  chunks: ChunkCoordinates[];
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
}

function broadcastChunksTerrainData({
  broadcaster,
  chunks,
  state,
  config,
}: IBroadcastChunkTerrainsDataInputs): void {
  const terrainMap = new TerrainMap(state.terrain, config);
  const terrains: TerrainDefinition[] = [];
  for (const chunk of chunks) {
    terrains.push(...terrainMap.loadChunkTerrains(chunk));
  }
  broadcastTerrainData({ broadcaster, terrain: terrains });
  return;
}

export interface IBroadcastPlayerSurroundingsTerrainDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  username: string;
}

function broadcastPlayerSurroundingsTerrainData({
  broadcaster,
  state,
  username,
  config,
}: IBroadcastPlayerSurroundingsTerrainDataInputs): void {
  const chunk_render_distance = config.chunk_render_distance;
  if (
    typeof chunk_render_distance !== "number" ||
    !Number.isInteger(chunk_render_distance) ||
    isNaN(chunk_render_distance) ||
    chunk_render_distance < 0
  ) {
    throw new TypeError(
      "Expected 'chunk_render_distance' to be a valid non-negative integer",
    );
  }

  const chunk_size: number = config.chunk_size;

  const chunk = loadUserChunk({
    state,
    config,
    username,
  });
  const chunks: ChunkCoordinates[] = [];
  for (
    let x = chunk.x - chunk_render_distance;
    x < chunk.x + chunk_render_distance;
    x++
  ) {
    for (
      let y = chunk.y - chunk_render_distance;
      y < chunk.y + chunk_render_distance;
      y++
    ) {
      chunks.push(
        new ChunkCoordinates({
          chunk_x: x,
          chunk_y: y,
          chunk_size,
        }),
      );
    }
  }

  broadcastChunksTerrainData({
    broadcaster,
    state,
    chunks,
    config,
  });
}

export {
  broadcastTerrainData,
  broadcastTerrainData as default,
  broadcastChunksTerrainData,
  broadcastPlayerSurroundingsTerrainData,
};
