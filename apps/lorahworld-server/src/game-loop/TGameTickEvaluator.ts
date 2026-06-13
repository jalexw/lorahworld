import type { LorahworldServerConfig } from "@/utils/config";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { IGameTickHooks } from "./IGameTickHooks";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { PlayerLeftEvent } from "@lorahworld/common/SocketEvents";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";

export type { IGameTickHooks } from "./IGameTickHooks";

export type TGameTickInput =
  | JoinGameRequest
  | ClientControlsInput
  | PlayerLeftEvent;

export interface IGameTickRunOptions {
  inputs: readonly TGameTickInput[];
  // Terrain queries received from clients since the last tick
  terrain_queries?: readonly QueryTerrainRequest[];
  server_config: LorahworldServerConfig;
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  logger: ILogger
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
