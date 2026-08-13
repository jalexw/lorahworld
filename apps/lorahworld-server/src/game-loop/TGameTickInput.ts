import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  BreakBlockRequest,
  CastSpellRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
  PlayerLeftEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";

export type TGameTickInput =
  | WorldJoinRequest
  | ClientControlsInput
  | PlayerLeftEvent
  | MeleeAttackRequest
  | CastSpellRequest
  | PlaceBlockRequest
  | BreakBlockRequest;
