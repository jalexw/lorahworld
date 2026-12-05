// Combat resolution, split out of the game state builder so each piece reads
// on its own: the discrete actions players take (resolved while the tick
// processes inputs) and the per-tick simulation steps that follow. Every one
// is a plain function taking the state it mutates (see
// ICombatSimulationOpts); the builder holds them together and owns the
// combat log they write into.

export type {
  IApplyDamageOpts,
  ICombatSimulationOpts,
} from "./combat-simulation-opts";
export {
  getPlayerStatsForCombat,
  getPlayerSkillsForCombat,
} from "./combat-simulation-opts";
export { getPlayerMaxHealth, refreshPlayerMaxHealth } from "./player-vitals";
export { trainSprintStamina } from "./apply-stamina-training";
export { resolveSetItemAbility } from "./apply-item-abilities";
export { resolveMeleeAttackStrike } from "./melee-strike-source";
export {
  launchSpellProjectiles,
  scaleSpellImpact,
  type ISpellCaster,
} from "./spell-effects";

export {
  damagePlayer,
  damageMob,
  type IMobDamageResult,
} from "./apply-damage";
export {
  PLAYER_INPUT_QUEUE_CAPACITY,
  enqueuePlayerInputs,
  takeNextPlayerInput,
  type TPlayerInputQueues,
} from "./player-input-queue";
export {
  getPlayerMaxStamina,
  getPlayerSprintStamina,
  snapshotPlayerStamina,
  type IPlayerStaminaSnapshot,
} from "./player-stamina";
export { healPlayer, healMob } from "./apply-healing";
export { resolveMeleeAttack } from "./apply-melee-attack";
export { resolveSpellCast } from "./apply-cast-spell";
export {
  getPlayerProjectileOrigin,
  clampAimPitch,
  sanitizeAimYaw,
} from "./player-projectile-origin";
export {
  resolveStartDrawingBow,
  resolveReleaseBow,
  type IArcherySimulationOpts,
} from "./apply-bow-actions";
export {
  grantSkillExperience,
  resolveSpendSkillPoint,
  resolveResetSkillTree,
  type ISkillSimulationOpts,
} from "./apply-skill-actions";
export { dropMobLoot, type IApplyMobLootOpts } from "./apply-mob-loot";
export {
  resolvePlaceBlock,
  resolveStartBreakingBlock,
  resolveStopBreakingBlock,
  advanceBlockBreaking,
  validateBlockEditActor,
  scatterDropsFromCell,
  type IBlockEditSimulationOpts,
} from "./apply-block-edit";
export {
  resolveTillSoil,
  resolvePlantSeed,
  resolveHarvestBlock,
} from "./apply-farming-actions";
export { resolveChestTransfer } from "./apply-chest-actions";
export {
  resolveMapEditorPlaceBlock,
  resolveMapEditorBreakBlock,
  resolvePlacePrefab,
  resolveEditTerrain,
  resolveMapEditorActor,
  MapEditRecorder,
  chunksCoveringCells,
  areChunksGenerated,
  reseatGroundCover,
  prefabGroundCellY,
  type TMapEditorActor,
  type IMapEditorSimulationOpts,
} from "./map-editor";
export {
  advanceFarming,
  isFarmingUpdateTick,
  type IAdvanceFarmingOpts,
} from "./advance-farming";
export {
  createFarmGrowthSurroundings,
  createTillingLookups,
} from "./farm-world-lookups";
export { payOutFarmHarvest } from "./harvest-farm-block";
export {
  spawnDroppedItem,
  simulateDroppedItems,
  collectDroppedItems,
  type IDroppedItemSimulationOpts,
  type ISpawnDroppedItemOpts,
} from "./dropped-items";
export {
  resolveMoveInventoryItem,
  resolveDropInventoryItem,
} from "./apply-inventory-actions";
export { resolveEquipItem, resolveUnequipItem } from "./apply-equipment-actions";
export {
  DEFAULT_HELD_HOTBAR_SLOT,
  forgetHeldItem,
  itemTypeInSlot,
  refreshHeldItems,
  refreshPlayerHeldItem,
  resolveSelectHeldItem,
  startHeldItem,
  type IHeldItemsOpts,
} from "./apply-held-items";
export {
  resolveConsumeInventoryItem,
  regeneratePlayerHealth,
  healthRegenForFood,
  stackHealthRegen,
} from "./apply-consume-item";
export { regeneratePlayerMana } from "./mana-regen";
export {
  stepPlayerMovements,
  physicsSubstepsForTick,
  type IStepPlayerMovementsOpts,
} from "./step-player-movements";
export { drinkPotionFromSlot } from "./apply-drink-potion";
export {
  resolveCraftItem,
  findPlayerCraftingStations,
  type ICraftingSimulationOpts,
} from "./apply-craft-item";
export { resolveSuicide } from "./apply-suicide";
export { applyDrowning } from "./apply-drowning";
export {
  resolveHealPlayer,
  resolveGiveItem,
  type IAdminPlayerCommandOpts,
} from "./apply-admin-player-commands";
export { resolveGrantSkillExperience } from "./apply-admin-grant-skill-experience";
export {
  resolveGrantLoadout,
  type IGrantLoadoutOpts,
} from "./apply-admin-grant-loadout";
export {
  isPlayerInGodMode,
  resolveSetGodMode,
  setPlayerGodMode,
} from "./apply-admin-set-god-mode";
export {
  getPlayerPartyId,
  setPlayerParty,
  arePlayersInSameParty,
  listPartyMembersNear,
  applySetPlayerParty,
} from "./parties";
export {
  getPlayerGameMode,
  getPlayerGameModeDefinition,
  setPlayerGameMode,
  isPlayerInvulnerable,
  resolveSetGameMode,
  type ISetGameModeOpts,
} from "./apply-admin-set-game-mode";
export { simulateMobs } from "./simulate-mobs";
export { simulateProjectiles } from "./simulate-projectiles";
export { advanceSpellZones, laySpellZone, listPlayersInZone } from "./spell-zones";
export { spawnMobsIfDue } from "./spawn-mobs";
export { despawnDistantMobs } from "./despawn-distant-mobs";
export {
  spawnStructureGarrisonsIfDue,
  listStructuresNear,
  structureGarrisonSize,
} from "./spawn-structure-garrisons";
export { launchMobProjectile } from "./mob-ranged-attack";
export {
  applyMobSpawningSetting,
  type IApplyMobSpawningSettingOpts,
  type IApplyMobSpawningSettingResult,
} from "./apply-set-mob-spawning";
export {
  detectPortalContacts,
  type IPortalContact,
  type IPortalContactDungeonEntrance,
} from "./detect-portal-contacts";

export * from "./dungeon";
export * from "./tutorial";
export * from "./npcs";
export * from "./emotes";
export * from "./spawn-points";
export * from "./quests";
export * from "./villages";
export { resolveShearMob, type IShearMobOpts } from "./apply-shear-mob";
export * from "./fishing";
export { resolveDyeItem } from "./apply-dye-item";
export { topUpPlayerItems, type IToppedUpItem } from "./top-up-items";
export {
  applyInventoryOnDeathSetting,
  type IApplyInventoryOnDeathSettingOpts,
  type IApplyInventoryOnDeathSettingResult,
} from "./apply-set-inventory-on-death";
export {
  applyBuildingSetting,
  isBuildingEnabled,
  type IApplyBuildingSettingResult,
} from "./apply-set-building";
export {
  applyPvpSetting,
  canSourceHarmPlayer,
  isPvpEnabled,
  type IApplyPvpSettingResult,
} from "./apply-set-pvp";
export {
  dropInventoryOnDeath,
  type IApplyDeathDropsOpts,
  type IDeathDrops,
} from "./apply-death-drops";
