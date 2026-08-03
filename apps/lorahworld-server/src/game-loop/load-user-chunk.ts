import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";

export interface ILoadUserChunkOpts {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  uid: string;
}

export default function loadUserChunk({
  state,
  config,
  uid,
}: ILoadUserChunkOpts): ChunkCoordinates {
  let position: [number, number, number];
  if (uid in state.player_positions && state.player_positions[uid]) {
    position = state.player_positions[uid].position;
  } else if (
    uid in state.player_spawn_locations &&
    state.player_spawn_locations[uid]
  ) {
    position = state.player_spawn_locations[uid];
  } else {
    position = [0, 0, 0] as const;
  }
  const chunkForPosition: ChunkCoordinates =
    ChunkCoordinates.fromWorldPositionTuple(position, config.chunk_size);
  return chunkForPosition;
}
