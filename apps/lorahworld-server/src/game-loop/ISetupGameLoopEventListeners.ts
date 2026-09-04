import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  BreakBlockRequest,
  CastSpellRequest,
  DropInventoryItemRequest,
  MoveInventoryItemRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";

export interface ISetupGameLoopEventListeners {
  addToJoinQueue: (joinGameRequest: WorldJoinRequest) => void;
  setLastPlayerInputs: (inputs: ClientControlsInput) => void;
  kickPlayer: (uid: string) => void;
  queryTerrain: (query: StampedQueryTerrainRequest) => void;
  meleeAttack: (attack: MeleeAttackRequest) => void;
  castSpell: (cast: CastSpellRequest) => void;
  placeBlock: (request: PlaceBlockRequest) => void;
  breakBlock: (request: BreakBlockRequest) => void;
  moveInventoryItem: (request: MoveInventoryItemRequest) => void;
  dropInventoryItem: (request: DropInventoryItemRequest) => void;
}
