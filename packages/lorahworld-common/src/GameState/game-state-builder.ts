// game-state-builder.ts
// Defines LorahworldServerGameStateBuilder
// Takes an input game state, allows chaining modifications to it, and then exporting it

import type { ILorahworldServerGameState } from "./game-state-schema";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { MeleeAttackRequest } from "@/SocketEvents/MeleeAttackRequest";
import type { CastSpellRequest } from "@/SocketEvents/CastSpellRequest";
import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { StartBreakingBlockRequest } from "@/SocketEvents/StartBreakingBlockRequest";
import type { StopBreakingBlockRequest } from "@/SocketEvents/StopBreakingBlockRequest";
import type { TillSoilRequest } from "@/SocketEvents/TillSoilRequest";
import type { PlantSeedRequest } from "@/SocketEvents/PlantSeedRequest";
import type { HarvestBlockRequest } from "@/SocketEvents/HarvestBlockRequest";
import type { ShearMobRequest } from "@/SocketEvents/ShearMobRequest";
import type { CastFishingLineRequest } from "@/SocketEvents/CastFishingLineRequest";
import type { ReelFishingLineRequest } from "@/SocketEvents/ReelFishingLineRequest";
import {
  advanceFishingLines,
  clearFishingLine,
  resolveCastFishingLine,
  resolveReelFishingLine,
  type IFishingSimulationOpts,
  type TFishingLogEntry,
} from "./simulation/fishing";
import type { SleepInBedRequest } from "@/SocketEvents/SleepInBedRequest";
import type { DyeItemRequest } from "@/SocketEvents/DyeItemRequest";
import type { ChestTransferRequest } from "@/SocketEvents/ChestTransferRequest";
import type { MoveInventoryItemRequest } from "@/SocketEvents/MoveInventoryItemRequest";
import type { DropInventoryItemRequest } from "@/SocketEvents/DropInventoryItemRequest";
import type { ConsumeInventoryItemRequest } from "@/SocketEvents/ConsumeInventoryItemRequest";
import type { CraftItemRequest } from "@/SocketEvents/CraftItemRequest";
import type { TalkToNpcRequest } from "@/SocketEvents/TalkToNpcRequest";
import type { ChooseDialogOptionRequest } from "@/SocketEvents/ChooseDialogOptionRequest";
import type { EquipItemRequest } from "@/SocketEvents/EquipItemRequest";
import type { SelectHeldItemRequest } from "@/SocketEvents/SelectHeldItemRequest";
import type { PlayEmoteRequest } from "@/SocketEvents/PlayEmoteRequest";
import {
  forgetHeldItem,
  refreshHeldItems,
  resolveSelectHeldItem,
  startHeldItem,
  type IHeldItemsOpts,
} from "./simulation/apply-held-items";
import type { UnequipItemRequest } from "@/SocketEvents/UnequipItemRequest";
import type { SuicideRequest } from "@/SocketEvents/SuicideRequest";
import type { StartDrawingBowRequest } from "@/SocketEvents/StartDrawingBowRequest";
import type { ReleaseBowRequest } from "@/SocketEvents/ReleaseBowRequest";
import type { SpendSkillPointRequest } from "@/SocketEvents/SpendSkillPointRequest";
import type { ResetSkillTreeRequest } from "@/SocketEvents/ResetSkillTreeRequest";
import type { SetItemAbilityRequest } from "@/SocketEvents/SetItemAbilityRequest";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import {
  restoreJoinRecords,
  snapshotPlayerState,
  type IPlayerStateSnapshot,
} from "./player-persistence";
import type { PlayerResumeState } from "./PlayerResumeState";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { ServerPlayerMovementData } from "./ServerPlayerMovementData";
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
import { MANA_REGEN_PER_SECOND } from "@/Combat/combat-constants";
import { getManaRegenMultiplier } from "@/StatusEffects/combat-effects";
import { resolvePlayerMovementEffects } from "@/StatusEffects/movement-effects";
import { advanceStatusEffects } from "./simulation/status-effects";
import {
  advanceWeather,
  setWeather,
  type TSetWeatherResult,
} from "@/Atmosphere/weather-simulation";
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
import { worldCollisionForGameState } from "./ground-sampler";
import {
  resolveMeleeAttack,
  resolveSpellCast,
  resolveStartDrawingBow,
  resolveReleaseBow,
  resolveSpendSkillPoint,
  resolveResetSkillTree,
  resolveSetItemAbility,
  trainSprintStamina,
  getPlayerMaxHealth,
  dropMobLoot,
  resolvePlaceBlock,
  resolveStartBreakingBlock,
  resolveStopBreakingBlock,
  advanceBlockBreaking,
  resolveTillSoil,
  resolvePlantSeed,
  resolveHarvestBlock,
  resolveChestTransfer,
  advanceFarming,
  resolveMoveInventoryItem,
  resolveDropInventoryItem,
  resolveConsumeInventoryItem,
  resolveCraftItem,
  type ICraftingSimulationOpts,
  resolveEquipItem,
  resolveUnequipItem,
  resolveSuicide,
  applyDrowning,
  regeneratePlayerHealth,
  resolveHealPlayer,
  resolveGiveItem,
  resolveGrantSkillExperience,
  resolveGrantLoadout,
  resolveSetGodMode,
  setPlayerGodMode,
  setPlayerParty,
  applySetPlayerParty,
  getPlayerGameModeDefinition,
  resolveSetGameMode,
  setPlayerGameMode,
  simulateDroppedItems,
  collectDroppedItems,
  type IDroppedItemSimulationOpts,
  simulateMobs,
  despawnDistantMobs,
  simulateProjectiles,
  advanceSpellZones,
  spawnMobsIfDue,
  spawnStructureGarrisonsIfDue,
  applyMobSpawningSetting,
  type IApplyMobSpawningSettingResult,
  applyInventoryOnDeathSetting,
  type IApplyInventoryOnDeathSettingResult,
  applyBuildingSetting,
  type IApplyBuildingSettingResult,
  applyPvpSetting,
  type IApplyPvpSettingResult,
  dropInventoryOnDeath,
  advanceDungeon,
  spawnDungeonPortalsIfDue,
  applyDungeonPortalsSetting,
  closeDungeonPortalSite,
  generateSpawnLocationForWorld,
  resolveOpenDungeonPortal,
  resolvePlacePrefab,
  resolveEditTerrain,
  type IMapEditorSimulationOpts,
  type IApplyDungeonPortalsSettingResult,
  type IDungeonPortalSiteOpts,
  type TDungeonLogEntry,
  advanceTutorial,
  creditTutorialDefeat,
  setPlayerDungeonsCleared,
  startPlayerTutorial,
  forgetPlayerTutorial,
  type TTutorialLogEntry,
  resolveTalkToNpc,
  resolveChooseDialogOption,
  forgetNpcConversation,
  type INpcDialogOpts,
  type TNpcLogEntry,
  setPlayerQuestLog,
  postVillageResidentsIfDue,
  creditPartyQuestKill,
  creditPlayersQuestDungeonClear,
  type IQuestSimulationOpts,
  type TQuestLogEntry,
  resolvePlayEmote,
  forgetPlayerEmote,
  type TEmoteLogEntry,
  resolveShearMob,
  resolveDyeItem,
  resolveSleepInBed,
  resolveBedSpawn,
  getPlayerSpawnCellInWorld,
  getPlayerSpawnPoints,
  setPlayerSpawnPoints,
  type TSpawnPointLogEntry,
  type ICombatSimulationOpts,
  type IArcherySimulationOpts,
  type IBlockEditSimulationOpts,
} from "./simulation";
import createDefaultGameState, {
  type IDefaultGameStateWorldSettings,
} from "./createDefaultGameState";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import getPlayersWhoNeedSpawnScheduled from "./who-is-missing-on-spawn-schedule";
import isPlayerAlive from "./isPlayerAlive";
import {
  gatherLivingAndDeadPlayers,
  type IGatherLivingAndDeadPlayersResult,
} from "./gatherLivingAndDeadPlayers";
import { stepPlayerMovement, PHYSICS_FIXED_TIMESTEP } from "@/Physics";
import {
  bodyClearHeight,
  type IPlayerCollisionBody,
  type IWorldCollision,
} from "@/physics/collision";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import {
  getPlayerMaxStamina,
  getPlayerSprintStamina,
} from "./simulation/player-stamina";
import {
  enqueuePlayerInputs,
  takeNextPlayerInput,
  type TPlayerInputQueues,
} from "./simulation/player-input-queue";
import type { ILogger } from "@/ILogger";
import TerrainMap from "@/Terrain/TerrainMap";
import ChunkCoordinates from "@/ChunkCoordinates";
import type { TerrainDefinition } from "@/Terrain";
import type { WorldId } from "@/WorldDefinition";
import { normalizeDaylightCyclePhase } from "@/WorldTime";
import { DEFAULT_PLAYER_FRICTION_MULTIPLIER } from "@/physics/MovementFriction";
import { DefaultCharacterAppearance } from "@/player";
import { DEFAULT_GAME_MODE_ID } from "@/GameModes/GameModeId";
import { isInputAllowedInGameMode } from "@/GameModes/world-interaction-inputs";
import isValidUuid from "@/isValidUuid";
import {
  createDefaultPlayerStats,
  type PlayerStats,
} from "@/PlayerStats/PlayerStatsSchema";
import { getMovementSpeedMultiplier } from "@/PlayerStats/stat-modifiers";

interface IBaseStateBuilderOpts {
  logger: ILogger;
  config: LorahworldServerConfig;
}

export interface IServerDefaultGameStateBuilderConstructorOpts extends IBaseStateBuilderOpts {
  world_id: WorldId;
}

export interface IServerGameStateBuilderConstructorOpts extends IBaseStateBuilderOpts {
  state: ILorahworldServerGameState;
}

/**
 * @name LorahworldServerGameStateBuilder
 * @see ILorahworldServerGameState
 * @constructor IServerGameStateBuilderConstructorOpts
 */
export class LorahworldServerGameStateBuilder implements IGameStateBuilder {
  private _state: ILorahworldServerGameState;
  public readonly config: LorahworldServerConfig;
  protected readonly logger: ILogger;
  /**
   * Combat happenings recorded while this builder mutates the state (damage
   * dealt, projectiles spawned/removed, mobs dying). Drained by the tick
   * pipeline and turned into broadcast events; see {@link TCombatLogEntry}.
   */
  private combatLog: TCombatLogEntry[] = [];
  /**
   * Block-grid happenings (placements, breaks) recorded while this builder
   * applies block edit inputs; drained per tick for broadcast + persistence.
   */
  private blockEditLog: TBlockEditLogEntry[] = [];
  /**
   * Inventory and dropped-item happenings (slots changed, drops spawned /
   * moved / collected); drained per tick for broadcast.
   */
  private inventoryLog: TInventoryLogEntry[] = [];
  /**
   * One answer per admin per-player command applied this tick (heal, give
   * item); drained per tick and routed back to the admin who asked.
   */
  private adminPlayerCommandResults: TAdminPlayerCommandResult[] = [];
  /**
   * What departing players carried (inventory, stats, vitals, location),
   * recorded as they leave; drained per tick so the server can persist it
   * for the character's next join.
   */
  private playerStateSnapshots: IPlayerStateSnapshot[] = [];
  /**
   * Dungeon happenings (a dungeon's progress, rifts opening and closing in
   * an overworld, lines for the chat); drained per tick for persistence,
   * broadcast and the server's bookkeeping of which dungeons are reachable.
   */
  private dungeonLog: TDungeonLogEntry[] = [];
  /**
   * Tutorial happenings (a player finishing a step or knocking a training
   * dummy down towards one, lines for one player's chat); drained per tick
   * for the broadcast.
   */
  private tutorialLog: TTutorialLogEntry[] = [];
  /**
   * Where players' conversations with NPCs stand (a node shown, a talk
   * ended); drained per tick for the broadcast.
   */
  private npcLog: TNpcLogEntry[] = [];
  /** Emotes players acted out (see simulation/emotes/); drained per tick for the broadcast. */
  private emoteLog: TEmoteLogEntry[] = [];
  // Spawn points made, lost or to be told since the last drain
  private spawnPointLog: TSpawnPointLogEntry[] = [];
  /** Fishing lines cast, biting, reeled in or lost (see simulation/fishing/); drained per tick. */
  private fishingLog: TFishingLogEntry[] = [];
  /** Quest logs changed and quest lines for a player's chat (see simulation/quests/); drained per tick. */
  private questLog: TQuestLogEntry[] = [];

  public static defaultGameState(
    world: WorldId,
    settings?: IDefaultGameStateWorldSettings,
  ): ILorahworldServerGameState {
    if (typeof world !== 'string') {
      throw new TypeError("Expected 'world' to be a string!");
    }
    return createDefaultGameState(world, settings);
  }

  public static defaultGameStateBuilder({
    world_id,
    config,
    logger
  }: IServerDefaultGameStateBuilderConstructorOpts): IGameStateBuilder {
    if (typeof world_id !== 'string') {
      throw new TypeError("Expected 'world_id' to be a string!");
    }
    const state: ILorahworldServerGameState = LorahworldServerGameStateBuilder.defaultGameState(world_id)
    const builder = new LorahworldServerGameStateBuilder({
      state,
      config,
      logger
    });
    return builder;
  }

  public static fromGameState({
    state,
    config,
    logger
  }: IServerGameStateBuilderConstructorOpts): LorahworldServerGameStateBuilder {
    return new LorahworldServerGameStateBuilder({
      config,
      logger,
      state
    });
  }

  protected get player_positions(): Record<string, ServerPlayerMovementData> {
    return this._state.player_positions;
  }

  protected get server_tick(): number {
    return this._state.server_tick;
  }

  protected get player_spawn_locations(): Record<
    string,
    [number, number, number]
  > {
    return this._state.player_spawn_locations;
  }

  protected get player_scheduled_spawns(): Record<string, number> {
    return this._state.player_scheduled_spawns;
  }

  protected get latest_player_inputs(): Record<string, ClientControlsInput> {
    return this._state.latest_player_inputs ?? {};
  }

  protected get users(): readonly string[] {
    return this._state.users;
  }

  protected get state(): ILorahworldServerGameState {
    return this._state;
  }

  protected set state(newState: ILorahworldServerGameState) {
    this._state = newState;
  }

  public exportState(): ILorahworldServerGameState {
    return this.state;
  }

  protected constructor({
    state,
    config,
    logger
  }: IServerGameStateBuilderConstructorOpts) {
    this._state = state;
    this.config = config;
    this.logger = logger;
  }

  public joinGame(joinReq: WorldJoinRequest): void {
    if (joinReq.type !== "join") {
      throw new TypeError(
        "Invalid request instance to join game! type !== 'join'",
      );
    } else if (typeof joinReq.uid !== 'string' || !isValidUuid(joinReq.uid)) {
      throw new TypeError(
        "Invalid user ID to join game with!",
      );
    } else if (
      typeof joinReq.character !== 'object' ||
      !joinReq.character ||
      !isValidUuid(joinReq.character.character_id)
    ) {
      throw new TypeError(
        "Invalid character to join game with!",
      );
    }
    const uid: string = joinReq.uid;

    const state = this.state;

    const users: Set<string> = new Set(state.users);

    if (users.has(uid)) {
      throw new Error(`Player '${uid}' is already in the game!`);
    }
    users.add(uid);

    // A character comes back with what they left with (see
    // player-persistence.ts): their inventory, stats, worn gear and skill
    // progress as persisted, and the vitals / spot their first spawn resumes from. A
    // character that has never played starts with empty pockets — items
    // come from the world (mined blocks, drops), not from the character
    // sheet — wearing the basic clothes dyed their default colours, and
    // every stat at its base value. Stats survive death (they are keyed by
    // the player, not by the spawn); everything is dropped on leave.
    const appearance = joinReq.character.appearance ?? DefaultCharacterAppearance;
    const restored = restoreJoinRecords(
      joinReq.persisted_state,
      state.world,
      appearance,
    );
    const player_resume_states: Record<string, PlayerResumeState> = {
      ...state.player_resume_states,
    };
    delete player_resume_states[uid];
    // A portal that names where to arrive (a dungeon's way out) wins over
    // the spot the character left from
    const resume: PlayerResumeState | null = joinReq.arrival_position
      ? { ...(restored.resume ?? {}), position: [...joinReq.arrival_position] }
      : restored.resume;
    if (resume) {
      player_resume_states[uid] = resume;
    }

    this.state = {
      ...state,
      users: [...users.values()],
      player_character_ids: {
        ...state.player_character_ids,
        [uid]: joinReq.character.character_id,
      },
      player_character_names: {
        ...state.player_character_names,
        [uid]: joinReq.character.name,
      },
      player_appearances: {
        ...state.player_appearances,
        [uid]: appearance,
      },
      player_inventories: {
        ...state.player_inventories,
        [uid]: restored.inventory,
      },
      player_equipment: {
        ...state.player_equipment,
        [uid]: restored.equipment,
      },
      player_stats: {
        ...state.player_stats,
        [uid]: restored.stats,
      },
      player_skills: {
        ...state.player_skills,
        [uid]: restored.skills,
      },
      player_resume_states,
    };
    setPlayerGodMode(this.state, uid, joinReq.god_mode === true);
    // The party they are in, which the main thread keeps across worlds
    setPlayerParty(this.state, uid, joinReq.party_id ?? null);
    setPlayerGameMode(this.state, uid, joinReq.game_mode ?? DEFAULT_GAME_MODE_ID);
    // In the tutorial, they pick up the step they left on (or start it)
    startPlayerTutorial(this.state, uid, restored.tutorial);
    // The dungeons they have cleared, which the overworld's rifts ask after
    setPlayerDungeonsCleared(this.state, uid, restored.dungeons_cleared);
    // Their quests — and the client hears its log on arrival
    setPlayerQuestLog(this.state, uid, restored.quests);
    this.questLog.push({ kind: "questLogUpdated", uid });
    // The beds they sleep in — and, if one of them is here, they hear so
    setPlayerSpawnPoints(this.state, uid, restored.spawn_points);
    const bed = getPlayerSpawnCellInWorld(this.state, uid);
    if (bed) {
      this.spawnPointLog.push({ kind: "spawnPointUpdated", uid, position: bed, reason: "restored" });
    }
    this.inventoryLog.push({ kind: "inventoryUpdated", uid });
    // Everyone in the world dresses the newcomer, and the newcomer dresses
    // everyone already there
    this.inventoryLog.push({ kind: "equipmentUpdated", uid });
    for (const other of state.users) {
      this.inventoryLog.push({ kind: "equipmentUpdated", uid: other, to_uid: uid });
    }
    // Likewise what everyone holds: the newcomer holds their first hotbar
    // slot until their client says which
    startHeldItem(this.heldItemsOpts(), uid, state.users);
  }

  /** See simulation/apply-held-items.ts. */
  protected heldItemsOpts(): IHeldItemsOpts {
    return {
      state: this._state,
      log: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
    };
  }

  public applySelectHeldItem(request: SelectHeldItemRequest): void {
    resolveSelectHeldItem(this.heldItemsOpts(), request);
  }

  /** Re-read every player's hand from their inventory (end of the tick). */
  public refreshHeldItems(): void {
    refreshHeldItems(this.heldItemsOpts());
  }

  /**
   * A player's stat block. Players who have joined always have one; the
   * default block stands in for anyone else (e.g. a uid mid-leave), so the
   * modifier formulas never see a missing record.
   */
  public getPlayerStats(uid: string): PlayerStats {
    return this._state.player_stats[uid] ?? createDefaultPlayerStats();
  }

  public leaveGame(uid: string): void {
    if (typeof uid !== 'string' || !isValidUuid(uid)) {
      throw new TypeError(
        "Invalid user ID to remove from game!",
      );
    }
    // What they carried goes to persistence before it leaves the state
    const snapshot: IPlayerStateSnapshot | null = snapshotPlayerState(
      this._state,
      uid,
    );
    if (snapshot) {
      this.playerStateSnapshots.push(snapshot);
    }
    forgetPlayerTutorial(this._state, uid);
    forgetNpcConversation(this._state, uid);
    forgetPlayerEmote(this._state, uid);
    setPlayerDungeonsCleared(this._state, uid, []);
    setPlayerSpawnPoints(this._state, uid, []);
    setPlayerQuestLog(this._state, uid, { active: [], completed: [] });
    // A line out goes with its angler (everyone's client drops it with them)
    clearFishingLine(this._state, uid);
    if (this._state.latest_player_inputs) {
      delete this._state.latest_player_inputs[uid];
    }
    if (this._state.pending_player_inputs) {
      delete this._state.pending_player_inputs[uid];
    }
    delete this._state.player_resume_states[uid];
    delete this._state.player_positions[uid];
    delete this._state.player_spawn_locations[uid];
    delete this._state.player_scheduled_spawns[uid];
    delete this._state.player_states[uid];
    delete this._state.player_last_death[uid];
    delete this._state.player_character_ids[uid];
    delete this._state.player_character_names[uid];
    delete this._state.player_appearances[uid];
    delete this._state.player_inventories[uid];
    delete this._state.player_equipment[uid];
    forgetHeldItem(this._state, uid);
    delete this._state.player_stats[uid];
    delete this._state.player_skills[uid];
    setPlayerGodMode(this._state, uid, false);
    setPlayerParty(this._state, uid, null);
    setPlayerGameMode(this._state, uid, DEFAULT_GAME_MODE_ID);
    // A break in progress goes with the player; tell the room to clear
    // the cracks it was drawing for them
    const breaking = this._state.block_breaking[uid];
    if (breaking) {
      delete this._state.block_breaking[uid];
      this.blockEditLog.push({
        kind: "blockBreakingStopped",
        position: breaking.position,
        by_uid: uid,
      });
    }
    this._state.users = this._state.users.filter((u) => u !== uid);
    this.logger.verbose(`Removed player '${uid}' from game state!`);
  }

  public spawnPlayerFromSchedule(uid: string): void {
    if (typeof uid !== 'string' || !isValidUuid(uid)) {
      throw new TypeError(
        "Invalid user ID to spawn into game!",
      );
    }

    const state = this.state;
    const users = new Set<string>(this.state.users);

    if (!users.has(uid)) {
      throw new Error(
        `Player '${uid}' not found in players list! Can't spawn them!`,
      );
    }

    // Validate spawn time
    if (
      !(uid in state.player_scheduled_spawns) ||
      typeof state.player_scheduled_spawns[uid] !== "number"
    ) {
      throw new Error(`Player '${uid}' not found in spawn schedule!`);
    }
    const spawn_time: number = state.player_scheduled_spawns[uid];
    if (spawn_time !== state.server_tick) {
      throw new Error(
        "Wrong time to spawn player! Current time does not match specified spawn time!",
      );
    }

    // Validate spawn location
    const spawn_location: [number, number, number] | undefined =
      state.player_spawn_locations[uid];
    if (!spawn_location) {
      throw new Error(`Failed to load spawn location for player '${uid}'`);
    }

    // Player state options. Max health is the configured maximum scaled by
    // the player's Stamina stat (a no-op at the base value) and their health
    // skills (the stamina tree).
    const max_health: number = getPlayerMaxHealth(state, this.config, uid);
    const max_mana: number = this.config.max_mana;
    // A rejoining character's first spawn resumes the vitals they left
    // with (capped by their maximum); every other spawn is a full one
    const resume: PlayerResumeState | undefined =
      state.player_resume_states[uid];
    const spawn_health: number =
      resume?.health !== undefined ? Math.min(resume.health, max_health) : max_health;
    const spawn_mana: number =
      resume?.mana !== undefined ? Math.min(resume.mana, max_mana) : max_mana;
    const player_resume_states: Record<string, PlayerResumeState> = {
      ...state.player_resume_states,
    };
    delete player_resume_states[uid];

    // Stand the body on its footing at the spawn point — on top of any
    // blocks built over it, never inside them
    const [spawn_x, spawn_y, spawn_z] = spawn_location;
    const spawn_position: [number, number, number] = [
      spawn_x,
      bodyClearHeight(
        worldCollisionForGameState(state, this.config.chunk_size),
        spawn_x,
        spawn_z,
        spawn_y,
        getPlayerCollisionBody(state.player_appearances[uid]),
      ),
      spawn_z,
    ];

    this.state = {
      ...this.state,
      player_resume_states,
      player_positions: {
        ...this.state.player_positions,
        [uid]: {
          uid,
          position: spawn_position,
          velocity: [0, 0, 0],
        },
      },
      player_states: {
        ...this.state.player_states,
        [uid]: {
          uid,
          health: spawn_health,
          max_health,
          mana: spawn_mana,
          max_mana,
        },
      },
    };
    return;
  }

  /** Beside the player's bed here, or null for none (a gone bed is forgotten). */
  private bedSpawnLocation(uid: string): [number, number, number] | null {
    if (getPlayerSpawnPoints(this._state, uid).length === 0) {
      return null;
    }
    const bed = resolveBedSpawn(
      this._state,
      worldCollisionForGameState(this._state, this.config.chunk_size),
      uid,
      getPlayerCollisionBody(this._state.player_appearances[uid]),
      (entry: TSpawnPointLogEntry): void => {
        this.spawnPointLog.push(entry);
      },
    );
    return bed?.kind === "bed" ? bed.position : null;
  }

  public get respawn_time(): number {
    return this.config.respawn_time;
  }

  public schedulePlayerSpawn(
    uid: string,
    time_ahead?: number | undefined,
  ): void {
    if (typeof uid !== "string" || !uid) {
      throw new TypeError(
        "Expected first argument to be a uid (as a string!)",
      );
    }

    const state: ILorahworldServerGameState = this.state;

    const users: Set<string> = new Set(state.users);
    if (!users.has(uid)) {
      throw new Error(
        `Player '${uid}' not found in users list! Cannot schedule them to be spawned!`,
      );
    }

    // A rejoining character comes back where they stood (see
    // player_resume_states); anyone else wakes by their bed here if they
    // have one (see simulation/spawn-points/), or gets the world's spawn —
    // a dungeon's entry hall, or a random spot near the overworld's origin
    const spawn_location: [number, number, number] =
      state.player_resume_states[uid]?.position ??
      this.bedSpawnLocation(uid) ??
      generateSpawnLocationForWorld(state);

    this.logger.verbose(
      `Generated spawn location for player '${uid}':` +
        `(${spawn_location[0].toFixed(2)},${spawn_location[1].toFixed(2)},${spawn_location[2].toFixed(2)})`,
    );

    const TIME_AHEAD: number =
      typeof time_ahead === "number" ? time_ahead : this.config.respawn_time;

    if (
      typeof TIME_AHEAD !== "number" ||
      isNaN(TIME_AHEAD) ||
      !Number.isInteger(TIME_AHEAD) ||
      TIME_AHEAD < 0
    ) {
      throw new TypeError(
        "Expected 'TIME_AHEAD' to be a non-negative integer!",
      );
    }

    const spawn_time: number = this.server_tick + TIME_AHEAD;
    this.state = {
      ...state,
      player_spawn_locations: {
        ...state.player_spawn_locations,
        [uid]: spawn_location,
      },
      player_scheduled_spawns: {
        ...state.player_scheduled_spawns,
        [uid]: spawn_time,
      },
      users: [...users.values()],
    };

    if (this.config.debug) {
      this.logger.verbose(
        `Scheduled player '${uid}' for spawn at ` +
          `(${spawn_location[0].toFixed(2)},${spawn_location[1].toFixed(2)},${spawn_location[2].toFixed(2)})` +
          `(scheduled at: '${spawn_time}') (current time: '${state.server_tick}')`,
      );
    }
  }

  public spawnPlayerImmediate(uid: string): void {
    if (typeof uid !== 'string' || !isValidUuid(uid)) {
      throw new TypeError("Expected first argument to be the uid of player to spawn!")
    }
    this.logger.verbose(
      `Scheduling player '${uid}' for immediate spawning!`,
    );
    this.schedulePlayerSpawn(uid, 0);
    this.spawnPlayerFromSchedule(uid);
    return;
  }

  /**
   * Set the input players' next physics steps run with directly, bypassing
   * the queue (tests and harnesses driving the simulation by hand). Live
   * inputs go through `queuePlayerInputs`.
   */
  public setLatestPlayerInputs(
    latest_updates: Map<string, ClientControlsInput>,
  ): void {
    const state = this.state;

    const latest_player_inputs = state.latest_player_inputs ?? {};
    for (const update of latest_updates.values()) {
      const uid = update.uid;
      latest_player_inputs[uid] = update;
    }
    this.state = {
      ...state,
      latest_player_inputs,
    };
    return;
  }

  /**
   * Queue movement inputs that arrived this tick, in arrival order, for the
   * players' upcoming physics steps (one input per fixed step; see
   * `simulation/player-input-queue.ts` for the jitter-buffer rules).
   */
  public queuePlayerInputs(
    arrivals: ReadonlyMap<string, readonly ClientControlsInput[]>,
  ): void {
    this.state = {
      ...this.state,
      pending_player_inputs: enqueuePlayerInputs(
        this.state.pending_player_inputs ?? {},
        arrivals,
      ),
    };
  }

  public clearPlayerInputs(players: string | readonly string[]): void {
    const playersToClear: readonly string[] = Array.isArray(players)
      ? players
      : [players];
    for (const playerToClear of playersToClear) {
      if (typeof playerToClear !== "string") {
        throw new TypeError(
          "Expected a string representing a player uid, but received non-string!",
        );
      }
      if (
        this._state.latest_player_inputs &&
        playerToClear in this._state.latest_player_inputs
      ) {
        delete this._state.latest_player_inputs[playerToClear];
      }
      if (
        this._state.pending_player_inputs &&
        playerToClear in this._state.pending_player_inputs
      ) {
        delete this._state.pending_player_inputs[playerToClear];
      }
    }
  }

  protected get deadPlayers(): Set<string> {
    return new Set<string>(
      this.users.filter(
        (uid: string) => !isPlayerAlive(this._state, uid),
      ),
    );
  }

  protected get livingPlayers(): Set<string> {
    return new Set<string>(
      this.users.filter((uid: string) =>
        isPlayerAlive(this._state, uid),
      ),
    );
  }

  /**
   * The living players the world reckons with as bodies (see
   * `GameModeDefinition.tangible`): everyone but spectators. These — not
   * every living player — are what monsters set on and spawn round, what
   * blows, arrows and auras reach, who pick up drops, breathe under water
   * and keep blocks out of the space they stand in.
   */
  protected get tangiblePlayers(): Set<string> {
    return new Set<string>(
      [...this.livingPlayers].filter(
        (uid: string): boolean => getPlayerGameModeDefinition(this._state, uid).tangible,
      ),
    );
  }

  /**
   * Whether a player's game mode lets them act on the world (attack, build,
   * farm, open chests, drop or eat items): the game loop drops the world
   * interaction inputs of anyone it does not (a spectator).
   */
  public canPlayerInteract(uid: string): boolean {
    return getPlayerGameModeDefinition(this._state, uid).interacts;
  }

  /**
   * Whether a player's game mode lets them make an input of this type (see
   * `isInputAllowedInGameMode`): the game loop drops the rest.
   */
  public canPlayerMakeInput(uid: string, type: string): boolean {
    return isInputAllowedInGameMode(type, getPlayerGameModeDefinition(this._state, uid));
  }

  public scheduleDeadPlayerSpawns(): void {
    const server_tick: number = this.server_tick;
    const player_scheduled_spawns = this._state.player_scheduled_spawns;
    const deadPlayers: Set<string> = this.deadPlayers;
    const playersNeedingSpawnScheduled: readonly string[] =
      getPlayersWhoNeedSpawnScheduled({
        server_tick,
        player_scheduled_spawns,
        deadPlayers,
      });
    if (playersNeedingSpawnScheduled.length === 0) {
      return;
    }
    this.logger.verbose(
      `Scheduling spawn${
        playersNeedingSpawnScheduled.length === 1 ? "" : "s"
      } for ${playersNeedingSpawnScheduled.length} dead player${
        playersNeedingSpawnScheduled.length === 1 ? "" : "s"
      }`,
    );

    playersNeedingSpawnScheduled.forEach(
      (deadPlayerNeedingSpawn: string): void => {
        this.schedulePlayerSpawn(
          deadPlayerNeedingSpawn,
          this.config.respawn_time,
        );
        return;
      },
    );
  } // end of scheduleDeadPlayerSpawns()

  public applyScheduledPlayerSpawns(): void {
    const state: ILorahworldServerGameState = this._state;
    const freshSpawnedPlayers: Set<string> = new Set<string>();
    for (const deadPlayer of this.deadPlayers) {
      if (
        deadPlayer in state.player_scheduled_spawns &&
        typeof state.player_scheduled_spawns[deadPlayer] === "number"
      ) {
        const spawn_time: number = state.player_scheduled_spawns[deadPlayer];
        if (this.server_tick === spawn_time) {
          freshSpawnedPlayers.add(deadPlayer);
        }
      }
    }

    // Validation
    for (const newPlayer of freshSpawnedPlayers) {
      if (this.server_tick !== state.player_scheduled_spawns[newPlayer]) {
        throw new Error(
          "Expected spawn time to match the current time if user included in the 'fresh spawned players' set!",
        );
      }
      if (!state.player_spawn_locations[newPlayer]) {
        throw new Error(
          "Expected a spawn location to be set if this point was reached!",
        );
      }
    }

    for (const newPlayer of freshSpawnedPlayers) {
      this.spawnPlayerFromSchedule(newPlayer);
    }
  } // end of applyScheduledPlayerSpawns()

  public gatherLivingAndDeadPlayers(): IGatherLivingAndDeadPlayersResult {
    return gatherLivingAndDeadPlayers(this._state);
  }

  public updatePlayerPositions(): void {
    const world: IWorldCollision = worldCollisionForGameState(
      this._state,
      this.config.chunk_size,
    );
    // Each player collides as their own character's body (a taller one
    // needs a taller tunnel); measured once per tick, not per sub-step
    const bodies: Map<string, IPlayerCollisionBody> = new Map();
    for (const uid of this.livingPlayers) {
      bodies.set(
        uid,
        getPlayerCollisionBody(this._state.player_appearances[uid]),
      );
    }
    // The physics step is a fixed 1/60s slice, but the server ticks at
    // config.tickrate. Run however many fixed sub-steps this tick needs for
    // simulated time to keep tracking real time (e.g. 40 ticks/s alternates
    // between 1 and 2 sub-steps). Deriving the count from the tick counter
    // keeps the cadence deterministic, and matches client-side prediction,
    // which advances one fixed step per 1/60s of real time.
    const substepsPerTick: number =
      1 / (this.config.tickrate * PHYSICS_FIXED_TIMESTEP);
    const server_tick: number = this.server_tick;
    const substeps: number =
      Math.round((server_tick + 1) * substepsPerTick) -
      Math.round(server_tick * substepsPerTick);
    const pending: TPlayerInputQueues = this._state.pending_player_inputs ?? {};
    const latest: Record<string, ClientControlsInput> =
      this._state.latest_player_inputs ?? {};
    // Seconds each player spent sprinting this tick: the stamina tree's
    // experience, banked and paid out once the steps are done
    const sprintSeconds: Map<string, number> = new Map();
    for (let substep = 0; substep < substeps; substep++) {
      for (const livingPlayer of this.livingPlayers) {
        const uid: string = livingPlayer;
        const movementData = this._state.player_positions[uid];
        if (!movementData) {
          throw new Error(
            `Failed to resolve movement data for player '${uid}'`,
          );
        }
        // Each fixed step consumes the next queued input (the one the
        // client predicted this very step with), holding the last one
        // when the queue has run dry
        const lastInput: ClientControlsInput | undefined =
          takeNextPlayerInput(pending, uid, latest[uid]);
        if (lastInput) {
          latest[uid] = lastInput;
        }

        // Update player position; a sprint only runs while the player's
        // stamina pays for it, the Speed stat scales the movement force,
        // and the world's friction (scaled by the player's own multiplier,
        // e.g. 0 under a frictionless spell) bleeds velocity away
        const step = stepPlayerMovement(
          lastInput ?? null,
          {
            position: movementData.position,
            velocity: movementData.velocity,
            stamina: getPlayerSprintStamina(this._state, uid),
          },
          {
            world,
            body: bodies.get(uid),
            movementSpeedMultiplier: getMovementSpeedMultiplier(
              this.getPlayerStats(uid),
            ),
            friction: {
              ground_friction: this._state.ground_friction,
              air_friction: this._state.air_friction,
              multiplier:
                this._state.player_states[uid]?.friction_multiplier ??
                DEFAULT_PLAYER_FRICTION_MULTIPLIER,
            },
            maxStamina: getPlayerMaxStamina(this._state, uid),
            // Haste, featherfall, water walking — the client predicts
            // with the same effects off playerStateUpdated
            effects: resolvePlayerMovementEffects(
              this._state.player_states[uid]?.status_effects,
            ),
            // ...and with the game mode's movement: a spectator flies
            // through everything
            movementMode: getPlayerGameModeDefinition(this._state, uid).movement,
          },
        );
        this._state.player_positions[uid] = {
          uid,
          position: step.position,
          velocity: step.velocity,
          last_input_sequence: lastInput?.sequence,
          // Held, or held down by a ceiling too low to stand up under
          crouching: step.crouching,
          // Afloat in water too deep to stand in
          swimming: step.swimming,
          sprinting: step.sprinting,
          stamina: step.stamina.stamina,
          stamina_exhausted: step.stamina.exhausted,
        };
        if (step.sprinting) {
          sprintSeconds.set(uid, (sprintSeconds.get(uid) ?? 0) + PHYSICS_FIXED_TIMESTEP);
        }
      }
    }
    this._state.latest_player_inputs = latest;
    this._state.pending_player_inputs = pending;
    if (sprintSeconds.size > 0) {
      const opts = this.combatSimulationOpts();
      for (const [uid, seconds] of sprintSeconds) {
        trainSprintStamina(opts, uid, seconds);
      }
    }
  }

  public drainCombatLog(): readonly TCombatLogEntry[] {
    const entries: TCombatLogEntry[] = this.combatLog;
    this.combatLog = [];
    return entries;
  }

  /**
   * The state, config, and combat log handed to each combat action and
   * simulation step (see `./simulation`). The living-player list is
   * snapshotted here, so a player killed part-way through a step still
   * counts as a target for the rest of it — and holds only the tangible
   * players, so spectators are never a target (see `tangiblePlayers`).
   */
  protected combatSimulationOpts(): IArcherySimulationOpts {
    return {
      state: this._state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: (entry: TCombatLogEntry): void => {
        this.combatLog.push(entry);
      },
      // A killing blow spills the victim's pockets per the world's
      // inventory-on-death rule, right where the body fell
      onPlayerKilled: (uid: string): void => {
        this.spillInventoryOnDeath(uid);
      },
      // ...and a slain mob drops its loot where it fell
      onMobKilled: (mob: ServerMobState, source: TCombatEntityRef): void => {
        dropMobLoot(this.droppedItemSimulationOpts(), mob);
        // ...and a training dummy knocked down counts towards its killer's
        // tutorial
        if (source.kind === "player" && creditTutorialDefeat(this._state, mob, source)) {
          this.tutorialLog.push({ kind: "tutorialProgress", uid: source.uid });
        }
        // ...and towards the quests that ask for it of its killer and of
        // their party members near them
        if (source.kind === "player") {
          creditPartyQuestKill(this.questSimulationOpts(), source.uid, mob.mob_type_id);
        }
      },
      // A shot spends an arrow; a missed arrow is left lying on the ground
      logInventory: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
      // A flower field plants its flowers on the block grid
      logBlockEdit: (entry: TBlockEditLogEntry): void => {
        this.blockEditLog.push(entry);
      },
    };
  }

  /** See simulation/apply-death-drops.ts; fired by the damage helpers. */
  protected spillInventoryOnDeath(uid: string): void {
    const drops = dropInventoryOnDeath(this.droppedItemSimulationOpts(), uid);
    if (drops) {
      this.logger.verbose(
        `Player '${uid}' died and dropped ${drops.dropped_item_ids.length} stack(s) (${this._state.inventory_on_death}).`,
      );
    }
  }

  public applyMeleeAttack(attack: MeleeAttackRequest): void {
    resolveMeleeAttack(this.combatSimulationOpts(), attack);
  }

  public applyCastSpell(cast: CastSpellRequest): void {
    resolveSpellCast(this.combatSimulationOpts(), cast);
  }

  public applyStartDrawingBow(request: StartDrawingBowRequest): void {
    resolveStartDrawingBow(this.combatSimulationOpts(), request);
  }

  public applyReleaseBow(request: ReleaseBowRequest): void {
    resolveReleaseBow(this.combatSimulationOpts(), request);
  }

  public applySpendSkillPoint(request: SpendSkillPointRequest): void {
    resolveSpendSkillPoint(this.combatSimulationOpts(), request);
  }

  public applyResetSkillTree(request: ResetSkillTreeRequest): void {
    resolveResetSkillTree(this.combatSimulationOpts(), request);
  }

  /** The inventory menu: bind a learned ability to a weapon, or clear a slot. */
  public applySetItemAbility(request: SetItemAbilityRequest): void {
    resolveSetItemAbility(this.droppedItemSimulationOpts(), request);
  }

  /** The chat's /suicide: the player kills their own character. */
  public applySuicide(request: SuicideRequest): void {
    resolveSuicide(this.combatSimulationOpts(), request);
  }

  /** Like combatSimulationOpts, but logging into the block edit log. */
  protected blockEditSimulationOpts(): IBlockEditSimulationOpts {
    return {
      state: this._state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: (entry: TBlockEditLogEntry): void => {
        this.blockEditLog.push(entry);
      },
      logInventory: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
      // A harvest earns botany experience (skillsUpdated)
      logCombat: (entry: TCombatLogEntry): void => {
        this.combatLog.push(entry);
      },
    };
  }

  /** Like combatSimulationOpts, but logging into the inventory log. */
  protected droppedItemSimulationOpts(): IDroppedItemSimulationOpts {
    return {
      state: this._state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
    };
  }

  public applyMoveInventoryItem(request: MoveInventoryItemRequest): void {
    resolveMoveInventoryItem(this.droppedItemSimulationOpts(), request);
  }

  public applyDropInventoryItem(request: DropInventoryItemRequest): void {
    resolveDropInventoryItem(this.droppedItemSimulationOpts(), request);
  }

  /** Eat one food item: starts (or tops up) the player's health regen. */
  public applyEquipItem(request: EquipItemRequest): void {
    resolveEquipItem(this.droppedItemSimulationOpts(), request);
  }

  public applyUnequipItem(request: UnequipItemRequest): void {
    resolveUnequipItem(this.droppedItemSimulationOpts(), request);
  }

  public applyConsumeInventoryItem(request: ConsumeInventoryItemRequest): void {
    resolveConsumeInventoryItem(this.droppedItemSimulationOpts(), request);
  }

  /** Like droppedItemSimulationOpts, plus the combat log a brew's experience goes to. */
  protected craftingSimulationOpts(): ICraftingSimulationOpts {
    return {
      ...this.droppedItemSimulationOpts(),
      logCombat: (entry: TCombatLogEntry): void => {
        this.combatLog.push(entry);
      },
    };
  }

  public applyCraftItem(request: CraftItemRequest): void {
    resolveCraftItem(this.craftingSimulationOpts(), request);
  }

  /** See simulation/quests/: the quests' own log, and the inventory's and combat log's for rewards. */
  protected questSimulationOpts(): IQuestSimulationOpts {
    return {
      state: this._state,
      config: this.config,
      logger: this.logger,
      logQuest: (entry: TQuestLogEntry): void => {
        this.questLog.push(entry);
      },
      logInventory: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
      logCombat: (entry: TCombatLogEntry): void => {
        this.combatLog.push(entry);
      },
    };
  }

  public drainQuestLog(): readonly TQuestLogEntry[] {
    const entries: TQuestLogEntry[] = this.questLog;
    this.questLog = [];
    return entries;
  }

  /** See simulation/npcs/: the talk's own log, and the tutorial's, inventory's and quests' for what replies do. */
  protected npcDialogOpts(): INpcDialogOpts {
    return {
      ...this.questSimulationOpts(),
      state: this._state,
      log: (entry: TNpcLogEntry): void => {
        this.npcLog.push(entry);
      },
      logTutorial: (entry: TTutorialLogEntry): void => {
        this.tutorialLog.push(entry);
      },
      logInventory: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
    };
  }

  public applyTalkToNpc(request: TalkToNpcRequest): void {
    resolveTalkToNpc(this.npcDialogOpts(), request);
  }

  public applyChooseDialogOption(request: ChooseDialogOptionRequest): void {
    resolveChooseDialogOption(this.npcDialogOpts(), request);
  }

  public drainNpcLog(): readonly TNpcLogEntry[] {
    const entries: TNpcLogEntry[] = this.npcLog;
    this.npcLog = [];
    return entries;
  }

  /** See simulation/emotes/apply-play-emote.ts. */
  public applyPlayEmote(request: PlayEmoteRequest): void {
    resolvePlayEmote(
      {
        state: this._state,
        tickrate: this.config.tickrate,
        log: (entry: TEmoteLogEntry): void => {
          this.emoteLog.push(entry);
        },
      },
      request,
    );
  }

  public drainEmoteLog(): readonly TEmoteLogEntry[] {
    const entries: TEmoteLogEntry[] = this.emoteLog;
    this.emoteLog = [];
    return entries;
  }

  /** See simulation/apply-shear-mob.ts. */
  public applyShearMob(request: ShearMobRequest): void {
    resolveShearMob(this.droppedItemSimulationOpts(), request);
  }

  /** See simulation/spawn-points/apply-sleep-in-bed.ts. */
  public applySleepInBed(request: SleepInBedRequest): void {
    resolveSleepInBed(
      {
        state: this._state,
        log: (entry: TSpawnPointLogEntry): void => {
          this.spawnPointLog.push(entry);
        },
      },
      request,
    );
  }

  public drainSpawnPointLog(): readonly TSpawnPointLogEntry[] {
    const entries: TSpawnPointLogEntry[] = this.spawnPointLog;
    this.spawnPointLog = [];
    return entries;
  }

  /** Like droppedItemSimulationOpts, plus the combat log (fishing experience) and the fishing log. */
  protected fishingSimulationOpts(): IFishingSimulationOpts {
    return {
      ...this.droppedItemSimulationOpts(),
      logCombat: (entry: TCombatLogEntry): void => {
        this.combatLog.push(entry);
      },
      logFishing: (entry: TFishingLogEntry): void => {
        this.fishingLog.push(entry);
      },
    };
  }

  /** See simulation/fishing/apply-cast-fishing-line.ts. */
  public applyCastFishingLine(request: CastFishingLineRequest): void {
    resolveCastFishingLine(this.fishingSimulationOpts(), request);
  }

  /** See simulation/fishing/apply-reel-fishing-line.ts. */
  public applyReelFishingLine(request: ReelFishingLineRequest): void {
    resolveReelFishingLine(this.fishingSimulationOpts(), request);
  }

  /** Bites, fish getting away, lines snapped or dropped (simulation/fishing/advance-fishing-lines.ts). */
  public advanceFishing(): void {
    advanceFishingLines(this.fishingSimulationOpts());
  }

  public drainFishingLog(): readonly TFishingLogEntry[] {
    const entries: TFishingLogEntry[] = this.fishingLog;
    this.fishingLog = [];
    return entries;
  }

  /** See simulation/apply-dye-item.ts. */
  public applyDyeItem(request: DyeItemRequest): void {
    resolveDyeItem(this.droppedItemSimulationOpts(), request);
  }

  /** Fly / land dropped items, then hand collectable ones to nearby players. */
  public updateDroppedItems(): void {
    simulateDroppedItems(this.droppedItemSimulationOpts());
    collectDroppedItems(this.droppedItemSimulationOpts());
  }

  /** Admin `/ondeath`: switch what a killed player's inventory does. */
  public applySetInventoryOnDeath(
    command: ISetInventoryOnDeathCommand,
  ): IApplyInventoryOnDeathSettingResult {
    const result = applyInventoryOnDeathSetting({
      state: this._state,
      inventory_on_death: command.inventory_on_death,
    });
    this.logger.log(
      `Inventory on death in world '${this.world_id}' set to ${result.inventory_on_death} by an admin (was ${result.previous}).`,
    );
    return result;
  }

  /** Admin `/building`: switch whether players may change the world's blocks. */
  public applySetBuilding(command: ISetBuildingCommand): IApplyBuildingSettingResult {
    const result = applyBuildingSetting(this._state, command.building);
    this.logger.log(
      `Building in world '${this.world_id}' set to ${result.building} by an admin (was ${result.previous}).`,
    );
    return result;
  }

  /** Admin `/pvp`: switch whether players may hurt each other. */
  public applySetPvp(command: ISetPvpCommand): IApplyPvpSettingResult {
    const result = applyPvpSetting(this._state, command.pvp);
    this.logger.log(
      `PvP in world '${this.world_id}' set to ${result.pvp} by an admin (was ${result.previous}).`,
    );
    return result;
  }

  /** Snapshots of the players who left since the last drain (to persist). */
  public drainPlayerStateSnapshots(): readonly IPlayerStateSnapshot[] {
    const snapshots: IPlayerStateSnapshot[] = this.playerStateSnapshots;
    this.playerStateSnapshots = [];
    return snapshots;
  }

  public drainInventoryLog(): readonly TInventoryLogEntry[] {
    const entries: TInventoryLogEntry[] = this.inventoryLog;
    this.inventoryLog = [];
    return entries;
  }

  /** Admin `/heal`: the command's result is queued for the tick to answer. */
  public applyHealPlayer(command: IHealPlayerCommand): void {
    this.adminPlayerCommandResults.push(
      resolveHealPlayer(this.droppedItemSimulationOpts(), command),
    );
  }

  /** Admin `/item`: as applyHealPlayer, logging the inventory change too. */
  public applyGiveItem(command: IGiveItemCommand): void {
    this.adminPlayerCommandResults.push(
      resolveGiveItem(this.droppedItemSimulationOpts(), command),
    );
  }

  /** Admin `/xp`: as applyHealPlayer, the player told of their progress. */
  public applyGrantSkillExperience(command: IGrantSkillExperienceCommand): void {
    this.adminPlayerCommandResults.push(
      resolveGrantSkillExperience(this.combatSimulationOpts(), command),
    );
  }

  /** Admin `/god`: the player made invulnerable, or mortal again. */
  public applySetGodMode(command: ISetGodModeCommand): void {
    this.adminPlayerCommandResults.push(resolveSetGodMode(this._state, command));
  }

  /** Admin `/gamemode`: the player switched to survival or spectator. */
  public applySetGameMode(command: ISetGameModeCommand): void {
    this.adminPlayerCommandResults.push(
      resolveSetGameMode(
        {
          state: this._state,
          chunk_size: this.config.chunk_size,
          logBlockEdit: (entry: TBlockEditLogEntry): void => {
            this.blockEditLog.push(entry);
          },
        },
        command,
      ),
    );
  }

  /** The map editor's prefab tool: a prefab set down whole, as one map edit. */
  public applyPlacePrefab(command: IPlacePrefabCommand): void {
    this.adminPlayerCommandResults.push(resolvePlacePrefab(this.mapEditorSimulationOpts(), command));
  }

  /** The map editor's terrain brush: one stroke, as one map edit. */
  public applyEditTerrain(command: IEditTerrainCommand): void {
    this.adminPlayerCommandResults.push(resolveEditTerrain(this.mapEditorSimulationOpts(), command));
  }

  protected mapEditorSimulationOpts(): IMapEditorSimulationOpts {
    return {
      state: this._state,
      config: this.config,
      logBlockEdit: (entry: TBlockEditLogEntry): void => {
        this.blockEditLog.push(entry);
      },
    };
  }

  /** Admin `/loadout`: every tree maxed and the ability weapons handed out. */
  public applyGrantLoadout(command: IGrantLoadoutCommand): void {
    this.adminPlayerCommandResults.push(
      resolveGrantLoadout(this.combatSimulationOpts(), command),
    );
  }

  public drainAdminPlayerCommandResults(): readonly TAdminPlayerCommandResult[] {
    const results: TAdminPlayerCommandResult[] = this.adminPlayerCommandResults;
    this.adminPlayerCommandResults = [];
    return results;
  }

  public applyPlaceBlock(request: PlaceBlockRequest): void {
    resolvePlaceBlock(this.blockEditSimulationOpts(), request);
  }

  public applyStartBreakingBlock(request: StartBreakingBlockRequest): void {
    resolveStartBreakingBlock(this.blockEditSimulationOpts(), request);
  }

  public applyStopBreakingBlock(request: StopBreakingBlockRequest): void {
    resolveStopBreakingBlock(this.blockEditSimulationOpts(), request);
  }

  /** One tick of mining for every player mid-break; completed breaks are logged. */
  public advanceBlockBreaking(): void {
    advanceBlockBreaking(this.blockEditSimulationOpts());
  }

  public applyTillSoil(request: TillSoilRequest): void {
    resolveTillSoil(this.blockEditSimulationOpts(), request);
  }

  public applyPlantSeed(request: PlantSeedRequest): void {
    resolvePlantSeed(this.blockEditSimulationOpts(), request);
  }

  public applyHarvestBlock(request: HarvestBlockRequest): void {
    resolveHarvestBlock(this.blockEditSimulationOpts(), request);
  }

  public applyChestTransfer(request: ChestTransferRequest): void {
    resolveChestTransfer(this.blockEditSimulationOpts(), request);
  }

  /** Grow crops and fill hives (see simulation/advance-farming.ts). */
  public advanceFarming(): void {
    advanceFarming({
      state: this._state,
      config: this.config,
      log: (entry: TBlockEditLogEntry): void => {
        this.blockEditLog.push(entry);
      },
    });
  }

  public drainBlockEdits(): readonly TBlockEditLogEntry[] {
    const entries: TBlockEditLogEntry[] = this.blockEditLog;
    this.blockEditLog = [];
    return entries;
  }

  public regenerateMana(): void {
    const manaPerTick: number = MANA_REGEN_PER_SECOND / this.config.tickrate;
    for (const uid of this.livingPlayers) {
      const playerState = this._state.player_states[uid];
      if (!playerState || playerState.mana >= playerState.max_mana) {
        continue;
      }
      // Clarity quickens the flow
      playerState.mana = Math.min(
        playerState.max_mana,
        playerState.mana + manaPerTick * getManaRegenMultiplier(playerState.status_effects),
      );
    }
  }

  /**
   * Drop the status effects that have worn off and let burns bite (see
   * simulation/status-effects/).
   */
  public advanceStatusEffects(): void {
    advanceStatusEffects(this.combatSimulationOpts());
  }

  /** Pay out one tick of every living player's food-driven health regen. */
  public regenerateHealth(): void {
    regeneratePlayerHealth(this._state, [...this.livingPlayers]);
  }

  /**
   * One tick of breath for every living player: held under water, drowned
   * once it runs out, refilled above it (see `simulation/apply-drowning.ts`).
   */
  public updateBreath(): void {
    applyDrowning(
      this.combatSimulationOpts(),
      this.tangiblePlayers,
      this.config.chunk_size,
      1 / this.config.tickrate,
    );
  }

  public updateProjectiles(): void {
    simulateProjectiles(this.combatSimulationOpts());
  }

  /**
   * Pulse the lingering spell zones that are due (wildfire, quicksand, a
   * sacred grove) and drop the ones whose time is up (see
   * `simulation/spell-zones.ts`).
   */
  public updateSpellZones(): void {
    advanceSpellZones(this.combatSimulationOpts());
  }

  public updateMobs(): void {
    simulateMobs(this.combatSimulationOpts());
  }

  public maybeSpawnMobs(): void {
    spawnMobsIfDue(this.combatSimulationOpts());
  }

  public maybeDespawnDistantMobs(): void {
    despawnDistantMobs(this.combatSimulationOpts());
  }

  /** Post the garrisons of structures players have come near (see @/Structures). */
  public maybeSpawnStructureGarrisons(): void {
    spawnStructureGarrisonsIfDue(this.combatSimulationOpts());
  }

  /**
   * Bring out the people of the villages players are near, and send those
   * of villages nobody is near home (see simulation/villages/).
   */
  public maybePostVillageResidents(): void {
    postVillageResidentsIfDue({
      state: this._state,
      config: this.config,
      log: (entry: TNpcLogEntry): void => {
        this.npcLog.push(entry);
      },
    });
  }

  /** Roll the world's weather forward one tick (see Atmosphere/weather-simulation.ts). */
  public advanceWeather(): void {
    const result = advanceWeather({
      state: this._state,
      tickrate: this.config.tickrate,
    });
    if (result.changed) {
      this.logger.verbose(
        `Weather in world '${this.world_id}' changed from ${result.changed.from} to ${result.changed.to}.`,
      );
    }
  }

  /**
   * Stamp the world's time of day onto the state (the game loop reads it off
   * the world's clock before simulating each tick), so the simulation knows
   * how dark the world is — see Atmosphere/world-light.ts.
   */
  public setDaylightCycle(daylight_cycle: number): void {
    this._state.daylight_cycle = normalizeDaylightCyclePhase(daylight_cycle);
  }

  /**
   * Stamp the world's clock onto the state beside its time of day, so the
   * simulation knows tonight's moon — a blood moon brings out more
   * monsters (see simulation/moon-monster-spawns.ts).
   */
  public setWorldTime(world_time_ms: number): void {
    if (!Number.isFinite(world_time_ms)) {
      throw new RangeError("'world_time_ms' must be a finite number!");
    }
    this._state.world_time_ms = Math.max(0, world_time_ms);
  }

  /** Admin `/weather`: switch the weather and start a fresh spell of it. */
  public applySetWeather(command: ISetWeatherCommand): TSetWeatherResult {
    const result = setWeather({
      state: this._state,
      tickrate: this.config.tickrate,
      weather: command.weather,
    });
    if (result.ok) {
      this.logger.log(
        `Weather in world '${this.world_id}' set to ${result.weather} by an admin (was ${result.previous}).`,
      );
    } else {
      this.logger.warn(
        `Ignoring setWeather '${command.weather}' for world '${this.world_id}': its atmosphere '${this._state.atmosphere}' cannot have that weather.`,
      );
    }
    return result;
  }

  /**
   * Admin `/mobs`: switch the world's mob spawning setting. Switching to
   * peaceful clears the monsters already in the world in the same tick
   * (the animals stay); switching to no-mobs clears every mob.
   */
  public applySetMobSpawning(
    command: ISetMobSpawningCommand,
  ): IApplyMobSpawningSettingResult {
    const opts: ICombatSimulationOpts = this.combatSimulationOpts();
    const result = applyMobSpawningSetting({
      state: opts.state,
      log: opts.log,
      mob_spawning: command.mob_spawning,
    });
    this.logger.log(
      `Mob spawning in world '${this.world_id}' set to ${result.mob_spawning} by an admin (was ${result.previous})` +
        (result.cleared_mob_ids.length > 0
          ? `; cleared ${result.cleared_mob_ids.length} mob(s).`
          : "."),
    );
    return result;
  }

  /** What the dungeon steps operate on (see simulation/dungeon/). */
  protected dungeonSimulationOpts(): IDungeonPortalSiteOpts {
    return {
      state: this._state,
      config: this.config,
      logger: this.logger,
      livingPlayers: [...this.tangiblePlayers],
      log: (entry: TDungeonLogEntry): void => {
        this.dungeonLog.push(entry);
      },
      logBlockEdit: (entry: TBlockEditLogEntry): void => {
        this.blockEditLog.push(entry);
      },
      // Everyone taking part in a dungeon as it falls counts it for their quests
      onDungeonCleared: (uids: readonly string[]): void => {
        creditPlayersQuestDungeonClear(this.questSimulationOpts(), uids);
      },
    };
  }

  /**
   * A dungeon world's step: post its roster as adventurers arrive, count
   * the slain, open the way out once they all are (see
   * simulation/dungeon/advance-dungeon.ts). A no-op outside dungeons.
   */
  public advanceDungeon(): void {
    advanceDungeon(this.dungeonSimulationOpts());
  }

  /** An overworld's rifts: close the expired, maybe open one near a player. */
  public maybeSpawnDungeonPortals(): void {
    spawnDungeonPortalsIfDue(this.dungeonSimulationOpts());
  }

  /** Admin `/dungeonportals`: switch whether rifts open; disabling closes them. */
  public applySetDungeonPortals(
    command: ISetDungeonPortalsCommand,
  ): IApplyDungeonPortalsSettingResult {
    const result = applyDungeonPortalsSetting(
      this.dungeonSimulationOpts(),
      command.dungeon_portals,
    );
    this.logger.log(
      `Dungeon portals in world '${this.world_id}' set to ${result.dungeon_portals} by an admin (was ${result.previous})` +
        (result.closed_dungeon_world_ids.length > 0
          ? `; closed ${result.closed_dungeon_world_ids.length} rift(s).`
          : "."),
    );
    return result;
  }

  /** Admin `/rift`: open a rift to a dungeon beside a player. */
  public applyOpenDungeonPortal(command: IOpenDungeonPortalCommand): void {
    this.adminPlayerCommandResults.push(
      resolveOpenDungeonPortal(this.dungeonSimulationOpts(), command),
    );
  }

  /** The server closing the rift to a dungeon that is gone. */
  public applyCloseDungeonPortal(command: ICloseDungeonPortalCommand): boolean {
    return closeDungeonPortalSite(this.dungeonSimulationOpts(), command.dungeon_world_id);
  }

  /** The server telling the world a player joined or left a party. */
  public applySetPlayerParty(command: ISetPlayerPartyCommand): boolean {
    return applySetPlayerParty(this._state, command);
  }

  public drainDungeonLog(): readonly TDungeonLogEntry[] {
    const entries: TDungeonLogEntry[] = this.dungeonLog;
    this.dungeonLog = [];
    return entries;
  }

  /**
   * The tutorial world's step: stand its training dummies up, raise its
   * rift out, and move every player on through the steps they have done
   * (see simulation/tutorial/advance-tutorial.ts). A no-op anywhere else.
   */
  public advanceTutorial(): void {
    advanceTutorial({
      state: this._state,
      config: this.config,
      log: (entry: TTutorialLogEntry): void => {
        this.tutorialLog.push(entry);
      },
      logInventory: (entry: TInventoryLogEntry): void => {
        this.inventoryLog.push(entry);
      },
      logBlockEdit: (entry: TBlockEditLogEntry): void => {
        this.blockEditLog.push(entry);
      },
    });
  }

  public drainTutorialLog(): readonly TTutorialLogEntry[] {
    const entries: TTutorialLogEntry[] = this.tutorialLog;
    this.tutorialLog = [];
    return entries;
  }

  public get currentPlayers(): Set<string> {
    return new Set(this._state.users);
  }

  public get terrain(): TerrainMap {
    return new TerrainMap(this.world_id, this._state.terrain, this.config, {
      blocks: this._state.blocks,
    });
  }

  public set terrain(terrain: TerrainMap) {
    this._state.terrain = terrain.data;
  }

  protected loadChunk(chunk: ChunkCoordinates): readonly TerrainDefinition[] {
    const terrain = new TerrainMap(this.world_id, this._state.terrain, this.config, {
      blocks: this._state.blocks,
    });
    const terrains = terrain.loadChunkTerrains(chunk);
    this.terrain = terrain;
    return terrains;
  }

  public get chunk_size(): number {
    return this.config.chunk_size;
  }

  public get world_id(): WorldId {
    return this.state.world satisfies WorldId;
  }
}

export default LorahworldServerGameStateBuilder;

export type { IGameStateBuilder } from "./IGameStateBuilder";
