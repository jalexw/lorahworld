import type { LorahworldServerConfig } from "@/utils/config";
import type { ILorahworldServerGameState, LorahworldServerGameState } from "./game-state";
import { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type LorahworldServer from "@/lorahworld-server";

export type TGameTickInput = JoinGameRequest;

export interface IGameTickRunOptions {
  inputs: readonly TGameTickInput[];
  server_time: number;
  server_config: LorahworldServerConfig;
  server: LorahworldServer;
  state: () => LorahworldServerGameState;
  setState: (state: ILorahworldServerGameState) => void;
  debug?: boolean;
}

export interface IGameTickOutput {
  processing_duration: number;
  stop: boolean;
}

export type TGameTickEvaluator = (opts: IGameTickRunOptions) => IGameTickOutput;