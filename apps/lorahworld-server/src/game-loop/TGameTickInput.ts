import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  StartBreakingBlockRequest,
  StopBreakingBlockRequest,
  CastSpellRequest,
  DropInventoryItemRequest,
  ConsumeInventoryItemRequest,
  MoveInventoryItemRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
  PlayerLeftEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type {
  TAdminPlayerCommand,
  TAdminWorldCommand,
} from "@lorahworld/common/GameState";

export type TGameTickInput =
  | WorldJoinRequest
  | ClientControlsInput
  | PlayerLeftEvent
  | MeleeAttackRequest
  | CastSpellRequest
  | PlaceBlockRequest
  | StartBreakingBlockRequest
  | StopBreakingBlockRequest
  | MoveInventoryItemRequest
  | DropInventoryItemRequest
  | ConsumeInventoryItemRequest
  // Admin per-player commands (heal, give item), answered through the
  // onAdminPlayerCommandResults hook
  | TAdminPlayerCommand
  // Admin whole-world commands (set weather), applied in queue order
  | TAdminWorldCommand;
