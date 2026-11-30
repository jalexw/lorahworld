import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  StartBreakingBlockRequest,
  StopBreakingBlockRequest,
  TillSoilRequest,
  PlantSeedRequest,
  HarvestBlockRequest,
  ChestTransferRequest,
  CastSpellRequest,
  DropInventoryItemRequest,
  ConsumeInventoryItemRequest,
  CraftItemRequest,
  TalkToNpcRequest,
  ShearMobRequest,
  CastFishingLineRequest,
  ReelFishingLineRequest,
  SleepInBedRequest,
  DyeItemRequest,
  ChooseDialogOptionRequest,
  EquipItemRequest,
  UnequipItemRequest,
  SelectHeldItemRequest,
  SuicideRequest,
  PlayEmoteRequest,
  MoveInventoryItemRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
  PlayerLeftEvent,
  WorldJoinRequest,
  StartDrawingBowRequest,
  ReleaseBowRequest,
  SpendSkillPointRequest,
  ResetSkillTreeRequest,
  SetItemAbilityRequest,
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
  // Farming: tilling, sowing and harvesting (see @lorahworld/common/Farming)
  | TillSoilRequest
  | PlantSeedRequest
  | HarvestBlockRequest
  // The chest dialog: moving items between a chest and the inventory
  | ChestTransferRequest
  | MoveInventoryItemRequest
  | DropInventoryItemRequest
  | ConsumeInventoryItemRequest
  // Crafting a recipe (the crafting dialog)
  | CraftItemRequest
  // Talking to NPCs: beginning a conversation, picking a reply
  | TalkToNpcRequest
  | ChooseDialogOptionRequest
  // Shearing a sheep, making a bed one's spawn point, dyeing a garment
  | ShearMobRequest
  // Casting a fishing line and reeling it in
  | CastFishingLineRequest
  | ReelFishingLineRequest
  | SleepInBedRequest
  | DyeItemRequest
  // Wearing an item out of the inventory / taking one off into it
  | EquipItemRequest
  | UnequipItemRequest
  // Holding another hotbar slot (what the world sees in the hand)
  | SelectHeldItemRequest
  // A player killing their own character (the chat's /suicide)
  | SuicideRequest
  // A player acting out an emote (the emote menu, the chat's /emote)
  | PlayEmoteRequest
  // Drawing and loosing a bow
  | StartDrawingBowRequest
  | ReleaseBowRequest
  // The skills dialog: spending a point, resetting a tree
  | SpendSkillPointRequest
  | ResetSkillTreeRequest
  // The inventory menu: binding abilities to weapons
  | SetItemAbilityRequest
  // Admin per-player commands (heal, give item), answered through the
  // onAdminPlayerCommandResults hook
  | TAdminPlayerCommand
  // Admin whole-world commands (set weather), applied in queue order
  | TAdminWorldCommand;
