import type { LorahworldServerConfig } from "@/utils/config";
import type { ILorahworldServerGameState } from "@/game-state";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type LorahworldServer from "@/lorahworld-server";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

export type TGameTickInput = JoinGameRequest | ClientControlsInput;

export interface IGameTickHooks {
  onFinishSimulate?: (state: ILorahworldServerGameState) => void;
  // After processing inputs, calculating new positions/states, and broadcasting all changes to clients
  onFinishTick?: (state: ILorahworldServerGameState) => void;
}

export interface IGameTickRunOptions {
  inputs: readonly TGameTickInput[];
  server_config: LorahworldServerConfig;
  server: LorahworldServer;
  state: ILorahworldServerGameState;
  // Pass hooks that can run at specific points in the tick cycle
  hooks?: IGameTickHooks;
  // Enable additional debug logging or behaviour
  debug?: boolean;
}

export interface IGameTickOutput {
  state: ILorahworldServerGameState;
  processing_duration: number;
  stop: boolean;
}

export type TGameTickEvaluator = (opts: IGameTickRunOptions) => IGameTickOutput;
