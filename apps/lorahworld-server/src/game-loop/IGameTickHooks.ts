// IGameTickHooks.ts
//
// Hooks can be defined that are run on each game tick iteration

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { ChunkCoordinates } from "@lorahworld/common/ChunkCoordinates";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";

export interface IGameTickHooks {
  onStartTick?: (state: ILorahworldServerGameState) => void;
  // After processing inputs
  onFinishProcessInputs?: (state: ILorahworldServerGameState) => void;
  // After calculating new positions/states
  onFinishSimulate?: (state: ILorahworldServerGameState) => void;
  // After processing inputs, calculating new positions/states, and broadcasting all changes to clients
  onFinishTick?: (state: ILorahworldServerGameState) => void;
  // Whenever terrain for a chunk is generated for the first time
  // (e.g. to persist the freshly generated chunk to the database)
  onChunkTerrainGenerated?: (
    chunk: ChunkCoordinates,
    terrains: readonly TerrainDefinition[],
  ) => void;
}
