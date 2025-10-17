import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import ChunkCoordinates from "@lorahworld/common/world/ChunkCoordinates";

export interface ILoadUserChunkOpts {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  username: string;
}

export default function loadUserChunk({
  state,
  config,
  username,
}: ILoadUserChunkOpts): ChunkCoordinates {
  let position: [number, number, number];
  if (username in state.player_positions && state.player_positions[username]) {
    position = state.player_positions[username].position;
  } else if (
    username in state.player_spawn_locations &&
    state.player_spawn_locations[username]
  ) {
    position = state.player_spawn_locations[username];
  } else {
    position = [0, 0, 0] as const;
  }
  const chunkForPosition: ChunkCoordinates =
    ChunkCoordinates.fromWorldPositionTuple(position, config.chunk_size);
  return chunkForPosition;
}
