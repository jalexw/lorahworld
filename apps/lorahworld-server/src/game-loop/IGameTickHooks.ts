// IGameTickHooks.ts
//
// Hooks can be defined that are run on each game tick iteration

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export interface IGameTickHooks {
  onStartTick?: (state: ILorahworldServerGameState) => void;
  // After processing inputs
  onFinishProcessInputs?: (state: ILorahworldServerGameState) => void;
  // After calculating new positions/states
  onFinishSimulate?: (state: ILorahworldServerGameState) => void;
  // After processing inputs, calculating new positions/states, and broadcasting all changes to clients
  onFinishTick?: (state: ILorahworldServerGameState) => void;
}
