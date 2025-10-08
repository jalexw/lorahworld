import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

export interface IGameStateBuilder {
  exportState(): ILorahworldServerGameState;
  spawnPlayer(joinReq: JoinGameRequest): void;
  setLatestPlayerInputs(latest_updates: Map<string, ClientControlsInput>): void;
}
