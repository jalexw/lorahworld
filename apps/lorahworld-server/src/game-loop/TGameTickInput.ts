import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  CastFireballRequest,
  MeleeAttackRequest,
  PlayerLeftEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";

export type TGameTickInput =
  | WorldJoinRequest
  | ClientControlsInput
  | PlayerLeftEvent
  | MeleeAttackRequest
  | CastFireballRequest;
