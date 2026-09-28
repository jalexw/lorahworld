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
  detectPortalContacts,
  type IPortalContact,
} from "./simulation/detect-portal-contacts";

export { isAdminWorldCommand } from "./admin-world-commands";
export type {
  ISetWeatherCommand,
  ISetMobSpawningCommand,
  ISetInventoryOnDeathCommand,
  TAdminWorldCommand,
} from "./admin-world-commands";
export {
  applyInventoryOnDeathSetting,
  type IApplyInventoryOnDeathSettingResult,
} from "./simulation/apply-set-inventory-on-death";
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
  IGrantGodModeCommand,
  IGrantedAbilityWeapon,
  TAdminPlayerCommand,
  TAdminPlayerCommandFailureCode,
  TAdminPlayerCommandResult,
} from "./admin-player-commands";
