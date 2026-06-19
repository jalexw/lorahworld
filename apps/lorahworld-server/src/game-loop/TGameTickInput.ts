import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { PlayerLeftEvent, JoinGameRequest } from "@lorahworld/common/SocketEvents";

export type TGameTickInput =
  | JoinGameRequest
  | ClientControlsInput
  | PlayerLeftEvent;
