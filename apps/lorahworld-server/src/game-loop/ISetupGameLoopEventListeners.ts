import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";

export interface ISetupGameLoopEventListeners {
  addToJoinQueue: (joinGameRequest: JoinGameRequest) => void;
  setLastPlayerInputs: (inputs: ClientControlsInput) => void;
  kickPlayer: (username: string) => void;
}
