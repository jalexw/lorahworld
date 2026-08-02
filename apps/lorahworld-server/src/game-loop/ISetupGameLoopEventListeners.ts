import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";

export interface ISetupGameLoopEventListeners {
  addToJoinQueue: (joinGameRequest: WorldJoinRequest) => void;
  setLastPlayerInputs: (inputs: ClientControlsInput) => void;
  kickPlayer: (uid: string) => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
}
