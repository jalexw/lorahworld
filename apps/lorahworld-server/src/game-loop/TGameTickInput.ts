import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  BreakBlockRequest,
  CastSpellRequest,
  DropInventoryItemRequest,
  MoveInventoryItemRequest,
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
  | BreakBlockRequest
  | MoveInventoryItemRequest
  | DropInventoryItemRequest;
