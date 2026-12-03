export {
  LorahworldServerGameStateBuilder,
  LorahworldServerGameStateBuilder as default,
} from "./game-state-builder";
export { createLorahworldGameStateSchema } from "./game-state-schema";

export { isValidGameState } from "./is-valid-game-state";

export type { ILorahworldServerGameState } from "./game-state-schema";
export type { ServerPlayerState } from "./ServerPlayerState";
export type { IGameStateBuilder } from "./game-state-builder";
export { serverPlayerStateSchema } from "./ServerPlayerState";
export { createHeldItemStateSchema } from "./held-item-state";
export type { HeldItemState } from "./held-item-state";
export { createPlayerResumeStateSchema } from "./PlayerResumeState";
export type { PlayerResumeState } from "./PlayerResumeState";
export {
  snapshotPlayerState,
  snapshotAllPlayerStates,
  restoreJoinRecords,
} from "./player-persistence";
export type {
  IPlayerStateSnapshot,
  IRestoredJoinRecords,
} from "./player-persistence";

export type { IGatherLivingAndDeadPlayersResult } from "./gatherLivingAndDeadPlayers";

export {
  createDefaultGameState,
  type IDefaultGameStateWorldSettings,
} from "./createDefaultGameState";

export {
  getPlayerMaxStamina,
  snapshotPlayerStamina,
  type IPlayerStaminaSnapshot,
} from "./simulation/player-stamina";
export {
  getPlayerGameMode,
  getPlayerGameModeDefinition,
  isPlayerInvulnerable,
} from "./simulation/apply-admin-set-game-mode";

export {
  detectPortalContacts,
  type IPortalContact,
  type IPortalContactDungeonEntrance,
} from "./simulation/detect-portal-contacts";

export { isAdminWorldCommand } from "./admin-world-commands";
export type {
  ISetWeatherCommand,
  ISetMobSpawningCommand,
  ISetInventoryOnDeathCommand,
  ISetBuildingCommand,
  ISetPvpCommand,
  ISetDungeonPortalsCommand,
  ICloseDungeonPortalCommand,
  ISetPlayerPartyCommand,
  TAdminWorldCommand,
} from "./admin-world-commands";
export {
  advanceDungeon,
  dungeonLayoutForState,
  dungeonExitGatePlan,
  dungeonStatusForState,
  findDungeonPortalSpot,
  findDungeonPortalSpotNear,
  openDungeonPortalSite,
  playerDungeonsCleared,
  setPlayerDungeonsCleared,
  creditDungeonClear,
  type IDungeonPortalSpot,
  type TDungeonPortalDestination,
  resolveOpenDungeonPortal,
  closeDungeonPortalSite,
  spawnDungeonPortalsIfDue,
  applyDungeonPortalsSetting,
  generateSpawnLocationForWorld,
  DUNGEON_PORTAL_NOTICE_RADIUS,
  type IApplyDungeonPortalsSettingResult,
  type IDungeonPortalSiteOpts,
  type TDungeonLogEntry,
  type TDungeonProgressLogEntry,
  type TDungeonWorldMessageLogEntry,
  type TDungeonPortalOpenedLogEntry,
  type TDungeonPortalClosedLogEntry,
} from "./simulation/dungeon";
export {
  advanceTutorial,
  tutorialLayoutForState,
  describeTutorialRiftReminder,
  tendTutorialDummies,
  raiseTutorialRiftIfDue,
  mayLeaveThroughTutorialRift,
  advancePlayerTutorial,
  creditTutorialDefeat,
  grantTutorialItems,
  finishTutorialStepThrough,
  startPlayerTutorial,
  forgetPlayerTutorial,
  tutorialProgressOf,
  TUTORIAL_DUMMY_RESPAWN_SECONDS,
  TUTORIAL_RIFT_REMINDER_SECONDS,
  type IAdvanceTutorialOpts,
  type TTutorialLogEntry,
  type TTutorialProgressLogEntry,
  type TTutorialMessageLogEntry,
} from "./simulation/tutorial";
export {
  resolveTalkToNpc,
  resolveChooseDialogOption,
  forgetNpcConversation,
  dialogContextFor,
  type INpcDialogOpts,
  type TNpcLogEntry,
  type TNpcDialogLogEntry,
  type TNpcsChangedLogEntry,
} from "./simulation/npcs";
export {
  resolvePlayEmote,
  forgetPlayerEmote,
  type IPlayEmoteOpts,
  type TPlayEmoteRefusal,
  type TEmoteLogEntry,
  type TEmotePlayedLogEntry,
} from "./simulation/emotes";
export {
  resolveSleepInBed,
  resolveBedSpawn,
  bedsideCells,
  findBedsideSpawnPosition,
  getPlayerSpawnPoints,
  setPlayerSpawnPoints,
  getPlayerSpawnCellInWorld,
  setPlayerSpawnCellInWorld,
  type ISleepInBedOpts,
  type TBedSpawn,
  type TSpawnPointLogEntry,
} from "./simulation/spawn-points";
export { resolveShearMob, type IShearMobOpts } from "./simulation/apply-shear-mob";
export {
  listVillagesNear,
  distanceToVillage,
  riftColumnsAllowedNear,
  isInVillage,
  postVillageResidentsIfDue,
  VILLAGE_RIFT_MARGIN,
  VILLAGE_RESIDENT_RADIUS,
  VILLAGE_RESIDENT_DISMISS_RADIUS,
  type IWorldVillage,
} from "./simulation/villages";
export {
  playerQuestLog,
  setPlayerQuestLog,
  playerQuestIngredientCounter,
  startPlayerQuest,
  completePlayerQuest,
  abandonPlayerQuest,
  describeQuestRewards,
  creditPlayerQuestKill,
  creditPartyQuestKill,
  creditPlayersQuestDungeonClear,
  type TQuestLogEntry,
  type TQuestLogUpdatedEntry,
  type TQuestMessageEntry,
  type IQuestSimulationOpts,
} from "./simulation/quests";
export {
  resolveCastFishingLine,
  resolveReelFishingLine,
  advanceFishingLines,
  getFishingLine,
  fishingWaterAt,
  type IFishingSimulationOpts,
  type IFishingCatchAnnouncement,
  type TFishingLogEntry,
} from "./simulation/fishing";
export { resolveDyeItem } from "./simulation/apply-dye-item";
export {
  applyInventoryOnDeathSetting,
  type IApplyInventoryOnDeathSettingResult,
} from "./simulation/apply-set-inventory-on-death";
export {
  applyBuildingSetting,
  isBuildingEnabled,
  type IApplyBuildingSettingResult,
} from "./simulation/apply-set-building";
export {
  applyPvpSetting,
  canSourceHarmPlayer,
  isPvpEnabled,
  type IApplyPvpSettingResult,
} from "./simulation/apply-set-pvp";
export {
  getPlayerPartyId,
  arePlayersInSameParty,
  listPartyMembersNear,
} from "./simulation/parties";
export {
  dropInventoryOnDeath,
  type IDeathDrops,
} from "./simulation/apply-death-drops";
export {
  applyMobSpawningSetting,
  type IApplyMobSpawningSettingResult,
} from "./simulation/apply-set-mob-spawning";

export { isAdminPlayerCommand } from "./admin-player-commands";
export type {
  IHealPlayerCommand,
  IGiveItemCommand,
  IGrantSkillExperienceCommand,
  IGrantLoadoutCommand,
  ISetGodModeCommand,
  ISetGameModeCommand,
  IOpenDungeonPortalCommand,
  IPlacePrefabCommand,
  IEditTerrainCommand,
  IGrantedAbilityWeapon,
  TAdminPlayerCommand,
  TAdminPlayerCommandFailureCode,
  TAdminPlayerCommandResult,
} from "./admin-player-commands";
export { groundSamplerForGameState, worldCollisionForGameState } from "./ground-sampler";
