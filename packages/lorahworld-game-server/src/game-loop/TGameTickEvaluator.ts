import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { IGameTickRunOptions } from "./IGameTickRunOptions";

export type { IGameTickRunOptions } from "./IGameTickRunOptions";
export type { IGameTickHooks } from "./IGameTickHooks";
export type { TGameTickInput } from './TGameTickInput';

export interface IGameTickOutput {
  state: ILorahworldServerGameState;
  processing_duration: number;
  stop: boolean;
}

export type TGameTickEvaluator = (opts: IGameTickRunOptions) => IGameTickOutput;
