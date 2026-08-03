import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "./JoinGameRequest";
import type { CreateCharacterRequest } from "./CreateCharacterRequest";
import type { UpdateCharacterAppearanceRequest } from "./UpdateCharacterAppearanceRequest";
import type { DeleteCharacterRequest } from "./DeleteCharacterRequest";
import type { QueryTerrainRequest } from "@/Terrain";
import type { WorldId } from "@/WorldDefinition";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  playerLeave: () => void;
  createCharacter: (request: CreateCharacterRequest) => void;
  updateCharacterAppearance: (request: UpdateCharacterAppearanceRequest) => void;
  deleteCharacter: (request: DeleteCharacterRequest) => void;
  queryMyCharacters: () => void;
  queryServerPlayerList: () => void;
  queryServerConfig: () => void;
  queryWorldPlayerList: (world: WorldId) => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
  queryPlayer: (uid: string) => void;
}
