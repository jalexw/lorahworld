import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export interface IGameLoop {
  start(state: ILorahworldServerGameState): void;
}
