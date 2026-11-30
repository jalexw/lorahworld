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
  SuicideRequest,
  PlayEmoteRequest,
  MoveInventoryItemRequest,
  EquipItemRequest,
  UnequipItemRequest,
  SelectHeldItemRequest,
  StartDrawingBowRequest,
  ReleaseBowRequest,
  SpendSkillPointRequest,
  ResetSkillTreeRequest,
  SetItemAbilityRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { TAdminPlayerCommand } from "@lorahworld/common/GameState";

export interface ISetupGameLoopEventListeners {
  addToJoinQueue: (joinGameRequest: WorldJoinRequest) => void;
  setLastPlayerInputs: (inputs: ClientControlsInput) => void;
  kickPlayer: (uid: string) => void;
  queryTerrain: (query: StampedQueryTerrainRequest) => void;
  meleeAttack: (attack: MeleeAttackRequest) => void;
  castSpell: (cast: CastSpellRequest) => void;
  placeBlock: (request: PlaceBlockRequest) => void;
  startBreakingBlock: (request: StartBreakingBlockRequest) => void;
  stopBreakingBlock: (request: StopBreakingBlockRequest) => void;
  /** Queue a player tilling the ground with a hoe. */
  tillSoil: (request: TillSoilRequest) => void;
  /** Queue a player sowing seeds on tilled soil. */
  plantSeed: (request: PlantSeedRequest) => void;
  /** Queue a player harvesting a ripe crop or a full bee hive. */
  harvestBlock: (request: HarvestBlockRequest) => void;
  /** Queue a player moving items between a chest and their inventory. */
  chestTransfer: (request: ChestTransferRequest) => void;
  moveInventoryItem: (request: MoveInventoryItemRequest) => void;
  dropInventoryItem: (request: DropInventoryItemRequest) => void;
  consumeInventoryItem: (request: ConsumeInventoryItemRequest) => void;
  /** Queue a player crafting a recipe (the crafting dialog). */
  craftItem: (request: CraftItemRequest) => void;
  /** Queue a player talking to an NPC, and picking a reply (see @lorahworld/common/Npcs). */
  talkToNpc: (request: TalkToNpcRequest) => void;
  chooseDialogOption: (request: ChooseDialogOptionRequest) => void;
  /** Queue a player shearing a woolly animal (see @lorahworld/common/Combat/mob-fleece). */
  shearMob: (request: ShearMobRequest) => void;
  castFishingLine: (request: CastFishingLineRequest) => void;
  reelFishingLine: (request: ReelFishingLineRequest) => void;
  /** Queue a player making a bed their spawn point here. */
  sleepInBed: (request: SleepInBedRequest) => void;
  /** Queue a player laying a dye on a garment (see @lorahworld/common/Dyes). */
  dyeItem: (request: DyeItemRequest) => void;
  equipItem: (request: EquipItemRequest) => void;
  unequipItem: (request: UnequipItemRequest) => void;
  /** Queue a player holding another hotbar slot (what the world sees in their hand). */
  selectHeldItem: (request: SelectHeldItemRequest) => void;
  /** Queue a player's request to kill their own character (the chat's /suicide). */
  suicide: (request: SuicideRequest) => void;
  /** Queue a player acting out an emote (the emote menu, the chat's /emote). */
  playEmote: (request: PlayEmoteRequest) => void;
  /** Queue a player starting to draw their bow. */
  startDrawingBow: (request: StartDrawingBowRequest) => void;
  /** Queue a player letting go of their bow (a shot, or lowering it). */
  releaseBow: (request: ReleaseBowRequest) => void;
  /** Queue a player spending a skill point (the skills dialog). */
  spendSkillPoint: (request: SpendSkillPointRequest) => void;
  /** Queue a player resetting a skill tree (the skills dialog). */
  resetSkillTree: (request: ResetSkillTreeRequest) => void;
  /** Queue a player binding an ability to a weapon (the inventory menu). */
  setItemAbility: (request: SetItemAbilityRequest) => void;
  /**
   * Queue an admin per-player command (heal, give item). Its result comes
   * back through the tick's `onAdminPlayerCommandResults` hook, keyed by the
   * command's request_id.
   */
  adminPlayerCommand: (command: TAdminPlayerCommand) => void;
}
