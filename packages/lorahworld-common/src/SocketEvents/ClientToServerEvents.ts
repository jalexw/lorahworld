import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "@/JoinGameRequest";
import { PlayerAppearanceDefinition } from "@/player";
import type { QueryTerrainRequest } from "@/Terrain";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  playerLeave: () => void;
  setUsername: (username: string) => void;
  setAppearance: (appearance: PlayerAppearanceDefinition) => void;
  queryUsers: () => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
  queryPlayer: (uid: string) => void;
}
