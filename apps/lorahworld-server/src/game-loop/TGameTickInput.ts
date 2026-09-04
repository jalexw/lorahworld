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
import type { TAdminPlayerCommand } from "@lorahworld/common/GameState";

export type TGameTickInput =
  | WorldJoinRequest
  | ClientControlsInput
  | PlayerLeftEvent
  | MeleeAttackRequest
  | CastSpellRequest
  | PlaceBlockRequest
  | BreakBlockRequest
  | MoveInventoryItemRequest
  | DropInventoryItemRequest
  // Admin per-player commands (heal, give item), answered through the
  // onAdminPlayerCommandResults hook
  | TAdminPlayerCommand;
