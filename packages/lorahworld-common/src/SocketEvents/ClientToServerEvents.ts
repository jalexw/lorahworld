import type { ClientControlsInput } from "@/ClientControlsInput";
import type { JoinGameRequest } from "@/JoinGameRequest";

export interface ClientToServerEvents {
  playerJoin: (joinGameRequest: JoinGameRequest) => void;
  playerMove: (input: ClientControlsInput) => void;
  playerLeave: () => void;
}
