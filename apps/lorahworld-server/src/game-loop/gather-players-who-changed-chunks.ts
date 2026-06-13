import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import ChunkCoordinates, { type ChunkId } from "@lorahworld/common/ChunkCoordinates";

/** Current chunk id of every player that has a position in the game state */
export function mapPlayerChunkIds(
  state: ILorahworldServerGameState,
  chunk_size: number,
): Map<string, ChunkId> {
  const chunkIds = new Map<string, ChunkId>();
  for (const [username, movementData] of Object.entries(
    state.player_positions,
  )) {
    if (!movementData) continue;
    chunkIds.set(
      username,
      ChunkCoordinates.fromWorldPositionTuple(
        movementData.position,
        chunk_size,
      ).chunk_id,
    );
  }
  return chunkIds;
}

export interface IGatherPlayersWhoChangedChunksInputs {
  /** Chunk ids per player captured before the tick was simulated */
  previousChunkIds: ReadonlyMap<string, ChunkId>;
  /** Game state after simulating the tick */
  state: ILorahworldServerGameState;
  chunk_size: number;
}

/**
 * Players whose position now belongs to a different chunk than before this
 * tick. Players that gained a position this tick (fresh spawns/respawns)
 * count as having changed chunks, so they receive their surroundings too.
 */
export default function gatherPlayersWhoChangedChunks({
  previousChunkIds,
  state,
  chunk_size,
}: IGatherPlayersWhoChangedChunksInputs): Set<string> {
  const playersWhoChangedChunks = new Set<string>();
  for (const [username, currentChunkId] of mapPlayerChunkIds(
    state,
    chunk_size,
  )) {
    const previousChunkId = previousChunkIds.get(username);
    if (!previousChunkId || previousChunkId !== currentChunkId) {
      playersWhoChangedChunks.add(username);
    }
  }
  return playersWhoChangedChunks;
}
