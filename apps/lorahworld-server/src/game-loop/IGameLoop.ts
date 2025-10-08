import type { ILorahworldServerGameState } from "@/game-state";

export interface IGameLoop {
  start(state: ILorahworldServerGameState): void;
}
