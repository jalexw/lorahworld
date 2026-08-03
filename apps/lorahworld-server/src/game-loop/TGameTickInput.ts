import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { PlayerLeftEvent, WorldJoinRequest } from "@lorahworld/common/SocketEvents";

export type TGameTickInput =
  | WorldJoinRequest
  | ClientControlsInput
  | PlayerLeftEvent;
