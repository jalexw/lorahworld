import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { StartBreakingBlockRequest } from "@/SocketEvents/StartBreakingBlockRequest";
import type { StopBreakingBlockRequest } from "@/SocketEvents/StopBreakingBlockRequest";
import type { TillSoilRequest } from "@/SocketEvents/TillSoilRequest";
import type { PlantSeedRequest } from "@/SocketEvents/PlantSeedRequest";
import type { HarvestBlockRequest } from "@/SocketEvents/HarvestBlockRequest";
import type { ChestTransferRequest } from "@/SocketEvents/ChestTransferRequest";
import type { MoveInventoryItemRequest } from "@/SocketEvents/MoveInventoryItemRequest";
import type { DropInventoryItemRequest } from "@/SocketEvents/DropInventoryItemRequest";
import type { ConsumeInventoryItemRequest } from "@/SocketEvents/ConsumeInventoryItemRequest";
import type { CraftItemRequest } from "@/SocketEvents/CraftItemRequest";
import type { TalkToNpcRequest } from "@/SocketEvents/TalkToNpcRequest";
import type { ChooseDialogOptionRequest } from "@/SocketEvents/ChooseDialogOptionRequest";
import type { TNpcLogEntry } from "./simulation/npcs/npc-log";
import type { TEmoteLogEntry } from "./simulation/emotes/emote-log";
import type { TSpawnPointLogEntry } from "./simulation/spawn-points/spawn-point-log";
import type { TQuestLogEntry } from "./simulation/quests/quest-log-entries";
import type { ShearMobRequest } from "@/SocketEvents/ShearMobRequest";
import type { CastFishingLineRequest } from "@/SocketEvents/CastFishingLineRequest";
import type { ReelFishingLineRequest } from "@/SocketEvents/ReelFishingLineRequest";
import type { SleepInBedRequest } from "@/SocketEvents/SleepInBedRequest";
import type { DyeItemRequest } from "@/SocketEvents/DyeItemRequest";
import type { PlayEmoteRequest } from "@/SocketEvents/PlayEmoteRequest";
import type { EquipItemRequest } from "@/SocketEvents/EquipItemRequest";
import type { UnequipItemRequest } from "@/SocketEvents/UnequipItemRequest";
import type { SelectHeldItemRequest } from "@/SocketEvents/SelectHeldItemRequest";
import type { SuicideRequest } from "@/SocketEvents/SuicideRequest";
import type { StartDrawingBowRequest } from "@/SocketEvents/StartDrawingBowRequest";
import type { ReleaseBowRequest } from "@/SocketEvents/ReleaseBowRequest";
import type { SpendSkillPointRequest } from "@/SocketEvents/SpendSkillPointRequest";
import type { ResetSkillTreeRequest } from "@/SocketEvents/ResetSkillTreeRequest";
import type { SetItemAbilityRequest } from "@/SocketEvents/SetItemAbilityRequest";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type {
  IGiveItemCommand,
  IGrantLoadoutCommand,
  ISetGodModeCommand,
  ISetGameModeCommand,
  IGrantSkillExperienceCommand,
  IHealPlayerCommand,
  IOpenDungeonPortalCommand,
  IPlacePrefabCommand,
  IEditTerrainCommand,
  TAdminPlayerCommandResult,
} from "./admin-player-commands";
import type {
  ICloseDungeonPortalCommand,
  ISetDungeonPortalsCommand,
  ISetInventoryOnDeathCommand,
  ISetBuildingCommand,
  ISetMobSpawningCommand,
  ISetPlayerPartyCommand,
  ISetPvpCommand,
  ISetWeatherCommand,
} from "./admin-world-commands";
import type { IApplyDungeonPortalsSettingResult } from "./simulation/dungeon/apply-set-dungeon-portals";
import type { TDungeonLogEntry } from "./simulation/dungeon/dungeon-log";
import type { TTutorialLogEntry } from "./simulation/tutorial/tutorial-log";
import type { TSetWeatherResult } from "@/Atmosphere/weather-simulation";
import type { IApplyMobSpawningSettingResult } from "./simulation/apply-set-mob-spawning";
import type { IApplyInventoryOnDeathSettingResult } from "./simulation/apply-set-inventory-on-death";
import type { IApplyBuildingSettingResult } from "./simulation/apply-set-building";
import type { IApplyPvpSettingResult } from "./simulation/apply-set-pvp";
import type { IGatherLivingAndDeadPlayersResult } from "./gatherLivingAndDeadPlayers";
import type { IPlayerStateSnapshot } from "./player-persistence";
import type TerrainMap from "@/Terrain/TerrainMap";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";

export interface IGameStateBuilder {
  exportState(): ILorahworldServerGameState;
  joinGame(joinReq: WorldJoinRequest): void;
  leaveGame(uid: string): void;
  schedulePlayerSpawn(uid: string, time_ahead?: number | undefined): void;
  spawnPlayerFromSchedule(uid: string): void;
  spawnPlayerImmediate(uid: string): void;
  setLatestPlayerInputs(latest_updates: Map<string, ClientControlsInput>): void;
  queuePlayerInputs(
    arrivals: ReadonlyMap<string, readonly ClientControlsInput[]>,
  ): void;
  clearPlayerInputs(players: string | readonly string[]): void;
  scheduleDeadPlayerSpawns(): void;
  applyScheduledPlayerSpawns(): void;
  gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult;
  respawn_time: number;
  updatePlayerPositions(): void;
  applyMeleeAttack(attack: MeleeAttackRequest): void;
  applyCastSpell(cast: CastSpellRequest): void;
  /** Start drawing a bow (the draw is timed from this tick). */
  applyStartDrawingBow(request: StartDrawingBowRequest): void;
  /** Loose the drawn bow's arrow(s), or lower it without a shot. */
  applyReleaseBow(request: ReleaseBowRequest): void;
  /** The skills dialog: learn a rank of a skill with an unspent point. */
  applySpendSkillPoint(request: SpendSkillPointRequest): void;
  /** The skills dialog: take back every point spent in a tree. */
  applyResetSkillTree(request: ResetSkillTreeRequest): void;
  /** The inventory menu: bind a learned ability to a weapon, or clear a slot. */
  applySetItemAbility(request: SetItemAbilityRequest): void;
  applySuicide(request: SuicideRequest): void;
  applyPlaceBlock(request: PlaceBlockRequest): void;
  applyStartBreakingBlock(request: StartBreakingBlockRequest): void;
  applyStopBreakingBlock(request: StopBreakingBlockRequest): void;
  advanceBlockBreaking(): void;
  /** A hoe tills the aimed-at ground into tilled soil (see @/Farming). */
  applyTillSoil(request: TillSoilRequest): void;
  /** Seeds are sown on tilled soil, becoming a crop. */
  applyPlantSeed(request: PlantSeedRequest): void;
  /** A ripe crop or a full bee hive is harvested. */
  applyHarvestBlock(request: HarvestBlockRequest): void;
  /** Items move between a chest and the player's inventory. */
  applyChestTransfer(request: ChestTransferRequest): void;
  /** Grow the world's crops and fill its hives (once a farming interval). */
  advanceFarming(): void;
  applyMoveInventoryItem(request: MoveInventoryItemRequest): void;
  applyDropInventoryItem(request: DropInventoryItemRequest): void;
  applyConsumeInventoryItem(request: ConsumeInventoryItemRequest): void;
  /** Craft a recipe (see simulation/apply-craft-item.ts). */
  applyCraftItem(request: CraftItemRequest): void;
  /** Begin talking to an NPC (see simulation/npcs/). */
  applyTalkToNpc(request: TalkToNpcRequest): void;
  /** Take a reply in a conversation with an NPC (see simulation/npcs/). */
  applyChooseDialogOption(request: ChooseDialogOptionRequest): void;
  /** Where players' conversations with NPCs stand, since the last drain. */
  drainNpcLog(): readonly TNpcLogEntry[];
  /** Act out an emote, unless dead, unseen or inside the cooldown (see simulation/emotes/). */
  applyPlayEmote(request: PlayEmoteRequest): void;
  /** The emotes acted out since the last drain. */
  drainEmoteLog(): readonly TEmoteLogEntry[];
  /** Shear a woolly animal with the held shears (see simulation/apply-shear-mob.ts). */
  applyShearMob(request: ShearMobRequest): void;
  applyCastFishingLine(request: CastFishingLineRequest): void;
  applyReelFishingLine(request: ReelFishingLineRequest): void;
  /** Make a bed the player's spawn point here (see simulation/spawn-points/). */
  applySleepInBed(request: SleepInBedRequest): void;
  /** Players' spawn points changed or to be told, since the last drain. */
  drainSpawnPointLog(): readonly TSpawnPointLogEntry[];
  /** Quest logs changed and quest lines for players' chat, since the last drain (see simulation/quests/). */
  drainQuestLog(): readonly TQuestLogEntry[];
  /** Lay a dye on a garment (see simulation/apply-dye-item.ts). */
  applyDyeItem(request: DyeItemRequest): void;
  applyEquipItem(request: EquipItemRequest): void;
  applyUnequipItem(request: UnequipItemRequest): void;
  /** The player holds another hotbar slot (see simulation/apply-held-items.ts). */
  applySelectHeldItem(request: SelectHeldItemRequest): void;
  /** Re-read every player's hand from their inventory (once a tick, last). */
  refreshHeldItems(): void;
  updateDroppedItems(): void;
  applyHealPlayer(command: IHealPlayerCommand): void;
  /** Admin `/rift`: open a rift to a dungeon beside a player (answered like the others). */
  applyOpenDungeonPortal(command: IOpenDungeonPortalCommand): void;
  applyGiveItem(command: IGiveItemCommand): void;
  applyGrantSkillExperience(command: IGrantSkillExperienceCommand): void;
  applyGrantLoadout(command: IGrantLoadoutCommand): void;
  /** Admin `/god`: make a player invulnerable or mortal again (answered like the others). */
  applySetGodMode(command: ISetGodModeCommand): void;
  /** Admin `/gamemode`: switch a player's game mode (answered like the others). */
  applySetGameMode(command: ISetGameModeCommand): void;
  /** The map editor's prefab tool: set a prefab down whole (answered like the others). */
  applyPlacePrefab(command: IPlacePrefabCommand): void;
  /** The map editor's terrain brush: one stroke (answered like the others). */
  applyEditTerrain(command: IEditTerrainCommand): void;
  /** Whether a player's game mode lets them act on the world (a spectator's does not). */
  canPlayerInteract(uid: string): boolean;
  /**
   * Whether a player's game mode lets them make an input of this type: a
   * spectator makes no world interaction, a map editor only the block edits.
   */
  canPlayerMakeInput(uid: string, type: string): boolean;
  regenerateMana(): void;
  regenerateHealth(): void;
  /** Drop worn-off status effects and let burns bite (see @/StatusEffects). */
  advanceStatusEffects(): void;
  /** One tick of breath: held under water, drowned once it runs out. */
  updateBreath(): void;
  updateMobs(): void;
  updateProjectiles(): void;
  /** Pulse the lingering spell zones that are due and drop the spent ones. */
  updateSpellZones(): void;
  maybeSpawnMobs(): void;
  /** One tick of weather: roll the current spell forward on the atmosphere's schedule. */
  advanceWeather(): void;
  /** Stamp the world's time-of-day phase, read off its clock, onto the state. */
  setDaylightCycle(daylight_cycle: number): void;
  /** Stamp the world's clock (ms since its epoch) onto the state, for the moon's cycle. */
  setWorldTime(world_time_ms: number): void;
  /** Admin `/weather`: switch the world's weather, if its atmosphere allows it. */
  applySetWeather(command: ISetWeatherCommand): TSetWeatherResult;
  /**
   * Admin `/mobs`: switch the world's mob spawning setting; `peaceful` also
   * clears the monsters already in the world, `no-mobs` every mob.
   */
  applySetMobSpawning(
    command: ISetMobSpawningCommand,
  ): IApplyMobSpawningSettingResult;
  /** Admin `/ondeath`: switch what a killed player's inventory does. */
  applySetInventoryOnDeath(
    command: ISetInventoryOnDeathCommand,
  ): IApplyInventoryOnDeathSettingResult;
  /** Admin `/building`: switch whether players may change the world's blocks. */
  applySetBuilding(command: ISetBuildingCommand): IApplyBuildingSettingResult;
  /** Admin `/pvp`: switch whether players may hurt each other. */
  applySetPvp(command: ISetPvpCommand): IApplyPvpSettingResult;
  /** Admin `/dungeonportals`: switch whether rifts open; disabling closes them. */
  applySetDungeonPortals(
    command: ISetDungeonPortalsCommand,
  ): IApplyDungeonPortalsSettingResult;
  /** The server closing the rift to a dungeon that is gone; false if none was open. */
  applyCloseDungeonPortal(command: ICloseDungeonPortalCommand): boolean;
  /** The server putting a player in a party, or out of one; false if nothing changed. */
  applySetPlayerParty(command: ISetPlayerPartyCommand): boolean;
  /** A dungeon world's step (no-op elsewhere): post the roster, count the slain, open the exit. */
  advanceDungeon(): void;
  /** An overworld's rifts: close the expired ones, maybe open one near a player. */
  maybeSpawnDungeonPortals(): void;
  /** Bring out the people of the villages players are near; send the rest home (see simulation/villages/). */
  maybePostVillageResidents(): void;
  drainDungeonLog(): readonly TDungeonLogEntry[];
  /** The tutorial world's step (see simulation/tutorial/); a no-op elsewhere. */
  advanceTutorial(): void;
  drainTutorialLog(): readonly TTutorialLogEntry[];
  drainCombatLog(): readonly TCombatLogEntry[];
  drainBlockEdits(): readonly TBlockEditLogEntry[];
  drainInventoryLog(): readonly TInventoryLogEntry[];
  drainAdminPlayerCommandResults(): readonly TAdminPlayerCommandResult[];
  drainPlayerStateSnapshots(): readonly IPlayerStateSnapshot[];
  currentPlayers: Set<string>;
  terrain: TerrainMap;
  chunk_size: number;
  config: LorahworldServerConfig;
}
