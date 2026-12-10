// IGameTickStateBroadcaster.ts

import type {
  AnnouncePlayerJoinedWorldEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/SocketEvents";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  WorldTimeSyncEvent,
  AnnounceWorldPlayerListEvent,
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
  AnnounceInventoryUpdatedEvent,
  AnnouncePlayerEquipmentUpdatedEvent,
  AnnouncePlayerHeldItemUpdatedEvent,
  AnnouncePlayerEmotedEvent,
  AnnounceSkillsUpdatedEvent,
  AnnounceDroppedItemUpdatedEvent,
  AnnounceDroppedItemRemovedEvent,
  AnnounceServerMessageEvent,
  AnnounceDungeonStatusEvent,
  AnnounceTutorialStatusEvent,
  AnnounceNpcsInWorldEvent,
  AnnounceNpcDialogEvent,
  AnnounceSpawnPointUpdatedEvent,
  AnnounceQuestLogEvent,
  AnnounceFishingLineUpdatedEvent,
  AnnounceMapEditedEvent,
} from "@lorahworld/common/SocketEvents";
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";

/**
 * Who a broadcast goes to: one player (their uid), several (their uids —
 * the payload is still encoded once), or, when absent, the whole world.
 */
export type TBroadcastAudience = string | readonly string[];

export interface IGameTickStateBroadcaster {
  timeSync(e: WorldTimeSyncEvent): void;
  playerJoinedWorld(e: AnnouncePlayerJoinedWorldEvent): void;
  /**
   * Where a player is goes to the players in range of them (see
   * game-loop/interest/), or to them alone when nobody else may see them
   * (a spectator, see @/GameModes); absent, to the whole world.
   */
  playerMoved(e: PlayerMovementEvent, audience?: TBroadcastAudience): void;
  playerLeft(uid: string, server_tick: number): void;
  worldPlayerList(e: AnnounceWorldPlayerListEvent): void;
  /** Like playerMoved: an unseen player's spawn goes to their room (`to_uid`) alone. */
  playerSpawned(e: AnnouncePlayerSpawnedEvent, to_uid?: string): void;
  playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent, to_uid?: string): void;
  /**
   * A player's health, mana, stats and effects: to the players in range of
   * them when it changes, and to those who just came into range when it has
   * not; absent, to the whole world.
   */
  playerStateUpdated(e: PlayerStateUpdatedEvent, audience?: TBroadcastAudience): void;
  /** A mob's state, every tick, to the players in range of it; absent, to the whole world. */
  mobStateUpdated(e: AnnounceMobStateEvent, audience?: TBroadcastAudience): void;
  mobDespawned(e: AnnounceMobDespawnedEvent): void;
  /** The players and mobs that went out of a player's range this tick: only ever to that player. */
  entitiesOutOfRange(e: AnnounceEntitiesOutOfRangeEvent, to_uid: string): void;
  projectileSpawned(e: AnnounceProjectileSpawnedEvent): void;
  projectileRemoved(e: AnnounceProjectileRemovedEvent): void;
  entityDamaged(e: AnnounceEntityDamagedEvent): void;
  entityHealed(e: AnnounceEntityHealedEvent): void;
  spellEffectPlayed(e: AnnounceSpellEffectPlayedEvent): void;
  blockPlaced(e: AnnounceBlockPlacedEvent): void;
  blockBroken(e: AnnounceBlockBrokenEvent): void;
  /** A block changed in place (a crop grew, a hive filled or was harvested). */
  blockUpdated(e: AnnounceBlockUpdatedEvent): void;
  blockBreakingStarted(e: AnnounceBlockBreakingStartedEvent): void;
  blockBreakingStopped(e: AnnounceBlockBreakingStoppedEvent): void;
  /** A map editor's prefab or stroke of the terrain brush, as one event (packed on the way). */
  mapEdited(e: AnnounceMapEditedEvent): void;
  /**
   * A player's inventory is theirs alone, so the snapshot always goes to
   * that player's room.
   */
  inventoryUpdated(e: AnnounceInventoryUpdatedEvent, to_uid: string): void;
  /**
   * What a player wears goes to the whole world (everyone draws it), except
   * the catch-up snapshots sent to a player who just joined (`to_uid`).
   */
  playerEquipmentUpdated(
    e: AnnouncePlayerEquipmentUpdatedEvent,
    to_uid?: string,
  ): void;
  /**
   * What a player holds goes to the whole world (everyone draws it in
   * their hand), except the catch-up snapshots sent to a joiner (`to_uid`).
   */
  playerHeldItemUpdated(
    e: AnnouncePlayerHeldItemUpdatedEvent,
    to_uid?: string,
  ): void;
  /** A player acted out an emote: to the whole world, the performer included. */
  playerEmoted(e: AnnouncePlayerEmotedEvent): void;
  /**
   * A player's skill progress is theirs alone, so the snapshot always goes
   * to that player's room.
   */
  skillsUpdated(e: AnnounceSkillsUpdatedEvent, to_uid: string): void;
  /**
   * Dropped item snapshots go to the whole world, except the catch-up
   * snapshots sent to a player who just joined (`to_uid`).
   */
  droppedItemUpdated(e: AnnounceDroppedItemUpdatedEvent, to_uid?: string): void;
  droppedItemRemoved(e: AnnounceDroppedItemRemovedEvent): void;
  /**
   * Chunk payloads are heavy and per-player, so they are sent to the one
   * player who needs them (`to_uid`) rather than the whole world. Omitting
   * the recipient falls back to a world-wide broadcast.
   */
  terrainLoaded(e: OnLoadTerrainEvent, to_uid?: string): void;
  /**
   * A line for the chat from the world itself (a rift opening nearby, a
   * dungeon cleared): to one player (`to_uid`), or to the whole world.
   */
  serverMessage(e: AnnounceServerMessageEvent, to_uid?: string): void;
  /**
   * A dungeon world's progress: to the whole world when it changes, or to a
   * player who just arrived (`to_uid`).
   */
  dungeonStatus(e: AnnounceDungeonStatusEvent, to_uid?: string): void;
  /**
   * A player's place in the tutorial: only ever to that player (`to_uid`),
   * only in the tutorial world.
   */
  tutorialStatus(e: AnnounceTutorialStatusEvent, to_uid: string): void;
  /** Every NPC in the world (see @lorahworld/common/Npcs): to a player as they arrive. */
  npcsInWorld(e: AnnounceNpcsInWorldEvent, to_uid: string): void;
  /** Where a player's conversation with an NPC stands: only ever to that player. */
  npcDialog(e: AnnounceNpcDialogEvent, to_uid: string): void;
  /** Where a player wakes in this world (their bed, or none): only ever to that player. */
  spawnPointUpdated(e: AnnounceSpawnPointUpdatedEvent, to_uid: string): void;
  /** A player's quest log, whole: only ever to that player. */
  questLog(e: AnnounceQuestLogEvent, to_uid: string): void;
  /**
   * A player's fishing line changed: to the whole world, except the
   * catch-up snapshots of lines already out sent to a joiner (`to_uid`).
   */
  fishingLineUpdated(e: AnnounceFishingLineUpdatedEvent, to_uid?: string): void;
}
