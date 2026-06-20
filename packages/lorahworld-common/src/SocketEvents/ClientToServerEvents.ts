import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "./JoinGameRequest";
import type { PlayerAppearanceDefinition } from "@/player";
import type { QueryTerrainRequest } from "@/Terrain";
import type { WorldId } from "@/WorldDefinition";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  playerLeave: () => void;
  setUsername: (username: string) => void;
  setAppearance: (appearance: PlayerAppearanceDefinition) => void;
  queryServerPlayerList: () => void;
  queryServerConfig: () => void;
  queryWorldPlayerList: (world: WorldId) => void;
  queryTerrain: (query: QueryTerrainRequest) => void;
  queryPlayer: (uid: string) => void;
}
