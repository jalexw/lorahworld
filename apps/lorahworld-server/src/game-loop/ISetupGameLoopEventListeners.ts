import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  CastFireballRequest,
  MeleeAttackRequest,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";

export interface ISetupGameLoopEventListeners {
  addToJoinQueue: (joinGameRequest: WorldJoinRequest) => void;
  setLastPlayerInputs: (inputs: ClientControlsInput) => void;
  kickPlayer: (uid: string) => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
  meleeAttack: (attack: MeleeAttackRequest) => void;
  castFireball: (cast: CastFireballRequest) => void;
}
