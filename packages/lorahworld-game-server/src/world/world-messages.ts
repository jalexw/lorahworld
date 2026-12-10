// world-messages.ts
//
// The message protocol exchanged between the main thread and a per-world game
// loop worker thread. Every payload here must be structured-clone-safe (plain
// objects/arrays/primitives) because it crosses a worker boundary via
// postMessage.

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { IWorldTerrainData } from "@lorahworld/common/TerrainMap";
import type {
  WorldJoinRequest,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
  WorldTimeSyncEvent,
  PlayerLeftEvent,
  AnnouncePlayerJoinedWorldEvent,
  AnnounceWorldPlayerListEvent,
  MeleeAttackRequest,
  CastSpellRequest,
  PlaceBlockRequest,
  StartBreakingBlockRequest,
  StopBreakingBlockRequest,
  TillSoilRequest,
  PlantSeedRequest,
  HarvestBlockRequest,
  ChestTransferRequest,
  AnnounceMobStateEvent,
  AnnounceMobDespawnedEvent,
  AnnounceEntitiesOutOfRangeEvent,
  AnnounceProjectileSpawnedEvent,
  AnnounceProjectileRemovedEvent,
  AnnounceEntityDamagedEvent,
  AnnounceEntityHealedEvent,
  AnnounceSpellEffectPlayedEvent,
  AnnounceBlockPlacedEvent,
  AnnounceBlockBrokenEvent,
  AnnounceBlockUpdatedEvent,
  AnnounceBlockBreakingStartedEvent,
  AnnounceBlockBreakingStoppedEvent,
  MoveInventoryItemRequest,
  EquipItemRequest,
  UnequipItemRequest,
  SelectHeldItemRequest,
  AnnouncePlayerHeldItemUpdatedEvent,
  AnnouncePlayerEmotedEvent,
  AnnouncePlayerEquipmentUpdatedEvent,
  DropInventoryItemRequest,
  ConsumeInventoryItemRequest,
  CraftItemRequest,
  TalkToNpcRequest,
  ShearMobRequest,
  CastFishingLineRequest,
  ReelFishingLineRequest,
  SleepInBedRequest,
  DyeItemRequest,
  AnnounceSpawnPointUpdatedEvent,
  AnnounceQuestLogEvent,
  AnnounceFishingLineUpdatedEvent,
  ChooseDialogOptionRequest,
  SuicideRequest,
  PlayEmoteRequest,
  StartDrawingBowRequest,
  ReleaseBowRequest,
  SpendSkillPointRequest,
  ResetSkillTreeRequest,
  SetItemAbilityRequest,
  AnnounceSkillsUpdatedEvent,
  AnnounceInventoryUpdatedEvent,
  AnnounceDroppedItemUpdatedEvent,
  AnnounceDroppedItemRemovedEvent,
  AnnounceServerMessageEvent,
  AnnounceDungeonStatusEvent,
  AnnounceTutorialStatusEvent,
  AnnounceNpcsInWorldEvent,
  AnnounceNpcDialogEvent,
  IPackedMapEditedEvent,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  StampedQueryTerrainRequest,
  IPackedTerrainPayload,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import type {
  IWorldBlockData,
  TPersistedBlockEdit,
  WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  IPlayerStateSnapshot,
  IPortalContact,
  TAdminPlayerCommand,
  TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
  WorldMovementFriction,
} from "@lorahworld/common/WorldDefinition";
import type {
  AtmosphereTypeId,
  WeatherCondition,
} from "@lorahworld/common/Atmosphere";
import type {
  DungeonTypeId,
  WorldDungeon,
  WorldDungeonProgress,
} from "@lorahworld/common/Dungeons";
import type { WorldPerfReport } from "@lorahworld/common/Perf";
import type { IPerfReportingConfig } from "@/utils/perf-config";

// ---------------------------------------------------------------------------
// Main thread -> Worker
// ---------------------------------------------------------------------------

/** Sent once, immediately after the worker is created, to start its loop. */
export interface IWorldInitMessage {
  type: "init";
  config: LorahworldServerConfig;
  world_id: WorldId;
  terrain: IWorldTerrainData;
  // The world's persisted voxel blocks (generated trees + player builds).
  blocks: IWorldBlockData;
  // The terrain generator the world is stored with (worlds row); the loop
  // falls back to config.default_terrain_generator when unset.
  terrain_generator?: string;
  // Unix timestamp (ms) the world's clock started at; drives the world's
  // day/night cycle broadcast in timeSync events.
  world_time_epoch_ms: number;
  // The world's mob spawning setting (worlds row); defaults to 'standard'
  // when unset.
  mob_spawning?: MobSpawningSetting;
  // The world's mob despawning setting (worlds row); defaults to 'distant'
  // when unset.
  mob_despawning?: MobDespawningSetting;
  // The world's ground / air movement friction (worlds row); defaults to the
  // shipped feel when unset.
  movement_friction?: WorldMovementFriction;
  // The world's atmosphere type (worlds row); defaults to 'overworld' when
  // unset. The world boots in the atmosphere's initial weather.
  atmosphere?: AtmosphereTypeId;
  // What a killed player's inventory does (worlds row); defaults to
  // 'keep_all' when unset.
  inventory_on_death?: InventoryOnDeathSetting;
  // Whether rifts to dungeons open in the world (worlds row); defaults to
  // 'disabled' when unset.
  dungeon_portals?: DungeonPortalsSetting;
  // Whether players may change the world's blocks (worlds row); defaults to
  // 'enabled' when unset ('disabled' in a dungeon world).
  building?: BuildingSetting;
  // Whether players may hurt each other in the world (worlds row); defaults
  // to 'enabled' when unset.
  pvp?: PvpSetting;
  // What makes the world a dungeon (its world_dungeons row): which dungeon,
  // its way out and its saved progress. Unset for every ordinary world.
  dungeon?: WorldDungeon | null;
  // How the world's game loop profiler reports (window length, slow tick
  // warnings); unset = the defaults.
  perf?: IPerfReportingConfig;
  // False when the host keeps neither generated chunks nor block edits: the
  // world then does not post them for persistence. Unset = it does.
  persist_world_edits?: boolean;
}

/**
 * A single client input forwarded to the world's game loop queues. The join
 * carries the resolved character (loaded from the database on the main
 * thread) because the worker never touches the database itself.
 */
export type TWorldInputMessage =
  | { type: "input"; kind: "join"; req: WorldJoinRequest }
  // received_at: Date.now() when the main thread got it off the socket, so
  // the worker can measure how long it waited for a tick
  | { type: "input"; kind: "move"; input: ClientControlsInput; received_at?: number }
  | { type: "input"; kind: "leave"; uid: string }
  | { type: "input"; kind: "queryTerrain"; query: StampedQueryTerrainRequest }
  | { type: "input"; kind: "meleeAttack"; attack: MeleeAttackRequest }
  | { type: "input"; kind: "castSpell"; cast: CastSpellRequest }
  | { type: "input"; kind: "placeBlock"; request: PlaceBlockRequest }
  | { type: "input"; kind: "startBreakingBlock"; request: StartBreakingBlockRequest }
  | { type: "input"; kind: "stopBreakingBlock"; request: StopBreakingBlockRequest }
  | { type: "input"; kind: "tillSoil"; request: TillSoilRequest }
  | { type: "input"; kind: "plantSeed"; request: PlantSeedRequest }
  | { type: "input"; kind: "harvestBlock"; request: HarvestBlockRequest }
  | { type: "input"; kind: "chestTransfer"; request: ChestTransferRequest }
  | { type: "input"; kind: "moveInventoryItem"; request: MoveInventoryItemRequest }
  | { type: "input"; kind: "dropInventoryItem"; request: DropInventoryItemRequest }
  | { type: "input"; kind: "consumeInventoryItem"; request: ConsumeInventoryItemRequest }
  | { type: "input"; kind: "craftItem"; request: CraftItemRequest }
  | { type: "input"; kind: "talkToNpc"; request: TalkToNpcRequest }
  | { type: "input"; kind: "shearMob"; request: ShearMobRequest }
  | { type: "input"; kind: "castFishingLine"; request: CastFishingLineRequest }
  | { type: "input"; kind: "reelFishingLine"; request: ReelFishingLineRequest }
  | { type: "input"; kind: "sleepInBed"; request: SleepInBedRequest }
  | { type: "input"; kind: "dyeItem"; request: DyeItemRequest }
  | { type: "input"; kind: "chooseDialogOption"; request: ChooseDialogOptionRequest }
  | { type: "input"; kind: "equipItem"; request: EquipItemRequest }
  | { type: "input"; kind: "unequipItem"; request: UnequipItemRequest }
  | { type: "input"; kind: "selectHeldItem"; request: SelectHeldItemRequest }
  | { type: "input"; kind: "suicide"; request: SuicideRequest }
  | { type: "input"; kind: "playEmote"; request: PlayEmoteRequest }
  | { type: "input"; kind: "startDrawingBow"; request: StartDrawingBowRequest }
  | { type: "input"; kind: "releaseBow"; request: ReleaseBowRequest }
  | { type: "input"; kind: "spendSkillPoint"; request: SpendSkillPointRequest }
  | { type: "input"; kind: "resetSkillTree"; request: ResetSkillTreeRequest }
  | { type: "input"; kind: "setItemAbility"; request: SetItemAbilityRequest }
  // An admin per-player command (heal, give item), already resolved to the
  // target's uid on the main thread; answered by an adminPlayerCommandResults
  // message carrying the command's request_id.
  | { type: "input"; kind: "adminPlayerCommand"; command: TAdminPlayerCommand };

/**
 * Rebases the world's clock (an admin's `setTime` command). The main thread
 * owns the database, so it resolves the new epoch and the worker just adopts
 * it for the `timeSync` broadcast of every subsequent tick.
 */
export interface IWorldSetTimeEpochMessage {
  type: "setWorldTimeEpoch";
  world_time_epoch_ms: number;
}

/**
 * Switches the world's weather (an admin's `setWeather` command). The main
 * thread has already checked the world's atmosphere allows the condition;
 * the loop applies it in game-loop order like any other discrete action.
 */
export interface IWorldSetWeatherMessage {
  type: "setWeather";
  weather: WeatherCondition;
}

/**
 * Switches the world's mob spawning setting (an admin's `setMobSpawning`
 * command). The main thread has already written it to the world's row; the
 * loop applies it in game-loop order, clearing the mobs the new setting
 * keeps out (the monsters for `peaceful`, every mob for `no-mobs`).
 */
export interface IWorldSetMobSpawningMessage {
  type: "setMobSpawning";
  mob_spawning: MobSpawningSetting;
}

/**
 * Switches what a killed player's inventory does (an admin's
 * `setInventoryOnDeath` command). The main thread has already written it to
 * the world's row; the loop applies it in game-loop order, so it decides
 * the next death and touches nothing already dropped or carried.
 */
export interface IWorldSetInventoryOnDeathMessage {
  type: "setInventoryOnDeath";
  inventory_on_death: InventoryOnDeathSetting;
}

/**
 * Switches whether players may change the world's blocks (an admin's
 * `setBuilding` command). The main thread has already written it to the
 * world's row; the loop applies it in game-loop order, so it decides the
 * next edit, and the next timeSync announces it.
 */
export interface IWorldSetBuildingMessage {
  type: "setBuilding";
  building: BuildingSetting;
}

/**
 * Switches whether players may hurt each other in the world (an admin's
 * `setPvp` command). The main thread has already written it to the world's
 * row; the loop applies it in game-loop order, so it decides the next blow.
 */
export interface IWorldSetPvpMessage {
  type: "setPvp";
  pvp: PvpSetting;
}

/**
 * Switches whether rifts to dungeons open in the world (an admin's
 * `setDungeonPortals`; the row has already been written). Disabling closes
 * every rift standing open, in game-loop order.
 */
export interface IWorldSetDungeonPortalsMessage {
  type: "setDungeonPortals";
  dungeon_portals: DungeonPortalsSetting;
}

/**
 * Closes the rift leading to a dungeon world, if one stands open here: the
 * main thread sends it once that dungeon is gone (cleared and left, so
 * deleted), so nobody steps into a dungeon that no longer exists.
 */
export interface IWorldCloseDungeonPortalMessage {
  type: "closeDungeonPortal";
  dungeon_world_id: WorldId;
}

/**
 * Puts a player in a party, or out of one (`party_id` null): the main
 * thread keeps the parties, which span worlds, and tells the world of its
 * players' as they join or leave one (see the parties/ controller). The
 * loop applies it in game-loop order; a player who has left is ignored.
 */
export interface IWorldSetPlayerPartyMessage {
  type: "setPlayerParty";
  uid: string;
  party_id: string | null;
}

/**
 * Asks the worker to save every player whose state changed since its last
 * autosave: at the end of its next tick it answers with an
 * "autosavePlayerStates" (see player-state-autosave.ts), so a crash loses
 * at most one autosave interval of what players carry.
 */
export interface IWorldAutosaveMessage {
  type: "autosave";
}

/** Asks the worker to stop its loop gracefully and acknowledge with "stopped". */
export interface IWorldShutdownMessage {
  type: "shutdown";
}

export type TMainToWorkerMessage =
  | IWorldInitMessage
  | TWorldInputMessage
  | IWorldSetTimeEpochMessage
  | IWorldSetWeatherMessage
  | IWorldSetMobSpawningMessage
  | IWorldSetInventoryOnDeathMessage
  | IWorldSetBuildingMessage
  | IWorldSetPvpMessage
  | IWorldSetDungeonPortalsMessage
  | IWorldCloseDungeonPortalMessage
  | IWorldSetPlayerPartyMessage
  | IWorldAutosaveMessage
  | IWorldShutdownMessage;

// ---------------------------------------------------------------------------
// Worker -> Main thread
// ---------------------------------------------------------------------------

/**
 * An outbound game event. `payload` is exactly the object the main thread will
 * pass to `server.to(room).emit(event, payload)`, so the relay needs no extra
 * mapping. Modeled as a discriminated union so the relay is exhaustive and
 * type-safe.
 *
 * When `to_uid` is set the main thread emits to that player's room (see
 * room-names.ts) instead of the whole world — used for terrain chunk
 * payloads, which are heavy and only relevant to the player they were
 * gathered for. When `to_uids` is set it emits once to those players' rooms
 * together — the players in range of a mob or another player (see
 * game-loop/interest/). Neither set: the whole world.
 */
export type TWorldBroadcastMessage = { to_uid?: string; to_uids?: readonly string[] } & (
  | { type: "broadcast"; event: "timeSync"; payload: WorldTimeSyncEvent }
  | { type: "broadcast"; event: "playerJoinedWorld"; payload: AnnouncePlayerJoinedWorldEvent }
  | { type: "broadcast"; event: "playerMoved"; payload: PlayerMovementEvent }
  | { type: "broadcast"; event: "playerLeft"; payload: PlayerLeftEvent }
  | { type: "broadcast"; event: "worldPlayerList"; payload: AnnounceWorldPlayerListEvent }
  | { type: "broadcast"; event: "playerSpawned"; payload: AnnouncePlayerSpawnedEvent }
  | {
      type: "broadcast";
      event: "playerSpawnScheduled";
      payload: AnnouncePlayerSpawnScheduledEvent;
    }
  | { type: "broadcast"; event: "playerStateUpdated"; payload: PlayerStateUpdatedEvent }
  | { type: "broadcast"; event: "mobStateUpdated"; payload: AnnounceMobStateEvent }
  | { type: "broadcast"; event: "mobDespawned"; payload: AnnounceMobDespawnedEvent }
  | { type: "broadcast"; event: "entitiesOutOfRange"; payload: AnnounceEntitiesOutOfRangeEvent }
  | { type: "broadcast"; event: "projectileSpawned"; payload: AnnounceProjectileSpawnedEvent }
  | { type: "broadcast"; event: "projectileRemoved"; payload: AnnounceProjectileRemovedEvent }
  | { type: "broadcast"; event: "entityDamaged"; payload: AnnounceEntityDamagedEvent }
  | { type: "broadcast"; event: "entityHealed"; payload: AnnounceEntityHealedEvent }
  | { type: "broadcast"; event: "spellEffectPlayed"; payload: AnnounceSpellEffectPlayedEvent }
  | { type: "broadcast"; event: "blockPlaced"; payload: AnnounceBlockPlacedEvent }
  | { type: "broadcast"; event: "blockBroken"; payload: AnnounceBlockBrokenEvent }
  | { type: "broadcast"; event: "blockUpdated"; payload: AnnounceBlockUpdatedEvent }
  | { type: "broadcast"; event: "blockBreakingStarted"; payload: AnnounceBlockBreakingStartedEvent }
  | { type: "broadcast"; event: "blockBreakingStopped"; payload: AnnounceBlockBreakingStoppedEvent }
  | { type: "broadcast"; event: "inventoryUpdated"; payload: AnnounceInventoryUpdatedEvent }
  | { type: "broadcast"; event: "playerEquipmentUpdated"; payload: AnnouncePlayerEquipmentUpdatedEvent }
  | { type: "broadcast"; event: "playerHeldItemUpdated"; payload: AnnouncePlayerHeldItemUpdatedEvent }
  | { type: "broadcast"; event: "playerEmoted"; payload: AnnouncePlayerEmotedEvent }
  | { type: "broadcast"; event: "skillsUpdated"; payload: AnnounceSkillsUpdatedEvent }
  | { type: "broadcast"; event: "droppedItemUpdated"; payload: AnnounceDroppedItemUpdatedEvent }
  | { type: "broadcast"; event: "droppedItemRemoved"; payload: AnnounceDroppedItemRemovedEvent }
  // Packed in the worker; its binary sections are transferred, not copied
  | { type: "broadcast"; event: "terrainLoaded"; payload: IPackedTerrainPayload }
  | { type: "broadcast"; event: "mapEdited"; payload: IPackedMapEditedEvent }
  | { type: "broadcast"; event: "serverMessage"; payload: AnnounceServerMessageEvent }
  | { type: "broadcast"; event: "dungeonStatus"; payload: AnnounceDungeonStatusEvent }
  | { type: "broadcast"; event: "tutorialStatus"; payload: AnnounceTutorialStatusEvent }
  | { type: "broadcast"; event: "npcsInWorld"; payload: AnnounceNpcsInWorldEvent }
  | { type: "broadcast"; event: "npcDialog"; payload: AnnounceNpcDialogEvent }
  | { type: "broadcast"; event: "spawnPointUpdated"; payload: AnnounceSpawnPointUpdatedEvent }
  | { type: "broadcast"; event: "questLog"; payload: AnnounceQuestLogEvent }
  | { type: "broadcast"; event: "fishingLineUpdated"; payload: AnnounceFishingLineUpdatedEvent }
);

/**
 * A freshly generated chunk to persist. `ChunkCoordinates` is a class with
 * getters, which does not survive structured clone, so we send the plain
 * coordinate fields and rebuild the instance on the main thread.
 */
export interface IWorldPersistChunkMessage {
  type: "persistChunk";
  chunk: { chunk_x: number; chunk_y: number; chunk_size: number };
  terrains: readonly TerrainDefinition[];
  // Voxel blocks generated with the chunk (tree trunks, canopies).
  blocks: readonly WorldBlockDefinition[];
}

/**
 * Blocks placed/broken by players this tick, to persist on the main thread
 * (breaking starts/stops change nothing on disk and are not forwarded).
 */
export interface IWorldPersistBlockEditsMessage {
  type: "persistBlockEdits";
  edits: readonly TPersistedBlockEdit[];
}

/**
 * What players who left this tick carried out (and, when the world stops,
 * what every player still in it carries), to persist on the main thread
 * for each character's next join. Posted before the "stopped" ack on
 * shutdown so the writes are queued before the handle flushes.
 */
export interface IWorldPersistPlayerStatesMessage {
  type: "persistPlayerStates";
  snapshots: readonly IPlayerStateSnapshot[];
}

/**
 * The answer to an "autosave": what the players still in the world carry,
 * for those whose state changed since the world last saved them. Persisted
 * like a departure's snapshot, but nobody's next join waits on it — a
 * player's leave is always reported (and queued) after any autosave taken
 * while they were in, so the leave's write is the one a rejoin loads.
 */
export interface IWorldAutosavePlayerStatesMessage {
  type: "autosavePlayerStates";
  snapshots: readonly IPlayerStateSnapshot[];
}

/**
 * Players standing inside a portal block, reported so the main thread can
 * move them to the portal's destination world (the swap needs the database
 * and Socket.IO, which the worker never touches). Contacts are intent, not
 * effect: the worker throttles re-reports while a player stays inside a
 * portal, and the main thread deduplicates against swaps already pending.
 */
export interface IWorldPortalContactsMessage {
  type: "portalContacts";
  contacts: readonly IPortalContact[];
}

/**
 * Answers to admin per-player commands the loop applied this tick, one per
 * command (matched to it by request_id), so the main thread can acknowledge
 * the admin's socket command with what actually happened.
 */
export interface IWorldAdminPlayerCommandResultsMessage {
  type: "adminPlayerCommandResults";
  results: readonly TAdminPlayerCommandResult[];
}

/**
 * A dungeon world's progress changed (a roster monster fell, the dungeon
 * was cleared): persist it, so the dungeon boots with its dead still dead.
 */
export interface IWorldPersistDungeonProgressMessage {
  type: "persistDungeonProgress";
  progress: WorldDungeonProgress;
}

/**
 * Rifts to dungeons that opened or closed in this world (a closed rift
 * means nobody can reach its dungeon any more), so the main thread can
 * create a dungeon world on its first entry and drop dungeons nobody can
 * get back into. Posted for every rift still open when the world stops,
 * too — rifts live only as long as their world runs.
 */
export interface IWorldDungeonPortalsMessage {
  type: "dungeonPortals";
  opened: readonly { dungeon_world_id: WorldId; dungeon_type_id: DungeonTypeId }[];
  closed: readonly WorldId[];
}

/** The world's game loop performance over the last report window. */
export interface IWorldPerfReportMessage {
  type: "perfReport";
  report: WorldPerfReport;
}

/** Sent in response to a "shutdown" once the loop has stopped scheduling ticks. */
export interface IWorldStoppedMessage {
  type: "stopped";
}

export type TWorkerToMainMessage =
  | TWorldBroadcastMessage
  | IWorldPersistChunkMessage
  | IWorldPersistBlockEditsMessage
  | IWorldPersistPlayerStatesMessage
  | IWorldAutosavePlayerStatesMessage
  | IWorldPortalContactsMessage
  | IWorldAdminPlayerCommandResultsMessage
  | IWorldPersistDungeonProgressMessage
  | IWorldDungeonPortalsMessage
  | IWorldPerfReportMessage
  | IWorldStoppedMessage;
