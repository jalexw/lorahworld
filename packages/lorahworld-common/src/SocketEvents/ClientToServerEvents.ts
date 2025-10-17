import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "@/JoinGameRequest";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  playerLeave: () => void;

  // Pass your coordinates and we'll tell you what's around you!
  loadTerrain: (playerCoords: [x: number, y: number]) => void;
}
