import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "./JoinGameRequest";
import type { CreateCharacterRequest } from "./CreateCharacterRequest";
import type { UpdateCharacterAppearanceRequest } from "./UpdateCharacterAppearanceRequest";
import type { DeleteCharacterRequest } from "./DeleteCharacterRequest";
import type { QueryTerrainRequest } from "@/Terrain";
import type { WorldId } from "@/WorldDefinition";
import type { SendChatMessageRequest } from "./SendChatMessageRequest";
import type { MeleeAttackRequest } from "./MeleeAttackRequest";
import type { CastFireballRequest } from "./CastFireballRequest";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  meleeAttack: (request: MeleeAttackRequest) => void;
  castFireball: (request: CastFireballRequest) => void;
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
  sendChatMessage: (request: SendChatMessageRequest) => void;
  /**
   * Latency probe used by the chat's /ping command: the server invokes the
   * acknowledgement immediately, so the caller's elapsed time is the
   * round-trip latency.
   */
  chatPing: (ack: () => void) => void;
}
