import type { PlayerMovementEvent, PlayerStateUpdatedEvent, ReportPlayerDetailsEvent } from "@/player";
import type {
  AnnouncePlayerSpawnedEvent,
} from "./AnnouncePlayerSpawnedEvent";
import type {
  AnnouncePlayerSpawnScheduledEvent,
} from "./AnnouncePlayerSpawnScheduledEvent";
import type {
  AnnouncePlayerJoinedServerEvent,
} from "./AnnouncePlayerJoinedServerEvent";
import type { WorldTimeSyncEvent } from "./WorldTimeSyncEvent";
import type { IPackedTerrainPayload } from "@/Terrain";
import type { AnnounceServerPlayerListEvent } from "./AnnounceServerPlayerListEvent";
import type { PlayerLeftEvent } from "./LeaveGameEvent";
import type { AnnounceWorldPlayerListEvent } from "./AnnounceWorldPlayerListEvent";
import type { AnnounceServerConfigEvent } from "./AnnounceServerConfigEvent";
import type { AnnouncePlayerJoinedWorldEvent } from "./AnnouncePlayerJoinedWorldEvent";
import type { AnnounceMyCharactersEvent } from "./AnnounceMyCharactersEvent";
import type { AnnounceCharacterCreatedEvent } from "./AnnounceCharacterCreatedEvent";
import type { AnnounceCharacterUpdatedEvent } from "./AnnounceCharacterUpdatedEvent";
import type { AnnounceCharacterDeletedEvent } from "./AnnounceCharacterDeletedEvent";
import type { AnnounceCharacterActionRejectedEvent } from "./AnnounceCharacterActionRejectedEvent";
import type { AnnounceChatMessageEvent } from "./AnnounceChatMessageEvent";
import type { AnnounceServerMessageEvent } from "./AnnounceServerMessageEvent";
import type { AnnouncePrivateMessageEvent } from "./AnnouncePrivateMessageEvent";
import type { AnnouncePartyUpdatedEvent } from "./AnnouncePartyUpdatedEvent";
import type { AnnouncePartyMessageEvent } from "./AnnouncePartyMessageEvent";
import type { AnnouncePartyNoticeEvent } from "./AnnouncePartyNoticeEvent";
import type { AnnouncePlayerEmotedEvent } from "./AnnouncePlayerEmotedEvent";
import type { AnnounceServerShuttingDownEvent } from "./AnnounceServerShuttingDownEvent";
import type { AnnounceMobStateEvent } from "./AnnounceMobStateEvent";
import type { AnnounceMobDespawnedEvent } from "./AnnounceMobDespawnedEvent";
import type { AnnounceEntitiesOutOfRangeEvent } from "./AnnounceEntitiesOutOfRangeEvent";
import type { AnnounceProjectileSpawnedEvent } from "./AnnounceProjectileSpawnedEvent";
import type { AnnounceProjectileRemovedEvent } from "./AnnounceProjectileRemovedEvent";
import type { AnnounceEntityDamagedEvent } from "./AnnounceEntityDamagedEvent";
import type { AnnounceEntityHealedEvent } from "./AnnounceEntityHealedEvent";
import type { AnnounceSpellEffectPlayedEvent } from "./AnnounceSpellEffectPlayedEvent";
import type { AnnounceBlockPlacedEvent } from "./AnnounceBlockPlacedEvent";
import type { AnnounceBlockUpdatedEvent } from "./AnnounceBlockUpdatedEvent";
import type { AnnounceBlockBrokenEvent } from "./AnnounceBlockBrokenEvent";
import type { AnnounceBlockBreakingStartedEvent } from "./AnnounceBlockBreakingStartedEvent";
import type { AnnounceBlockBreakingStoppedEvent } from "./AnnounceBlockBreakingStoppedEvent";
import type { AnnounceWorldDeletedEvent } from "./AnnounceWorldDeletedEvent";
import type { AnnounceWorldSwappedEvent } from "./AnnounceWorldSwappedEvent";
import type { AnnounceWorldJoinedEvent } from "./AnnounceWorldJoinedEvent";
import type { AnnounceInventoryUpdatedEvent } from "./AnnounceInventoryUpdatedEvent";
import type { AnnouncePlayerEquipmentUpdatedEvent } from "./AnnouncePlayerEquipmentUpdatedEvent";
import type { AnnouncePlayerHeldItemUpdatedEvent } from "./AnnouncePlayerHeldItemUpdatedEvent";
import type { AnnounceSkillsUpdatedEvent } from "./AnnounceSkillsUpdatedEvent";
import type { AnnounceDroppedItemUpdatedEvent } from "./AnnounceDroppedItemUpdatedEvent";
import type { AnnounceDroppedItemRemovedEvent } from "./AnnounceDroppedItemRemovedEvent";
import type { AnnounceDungeonStatusEvent } from "./AnnounceDungeonStatusEvent";
import type { AnnounceTutorialStatusEvent } from "./AnnounceTutorialStatusEvent";
import type { AnnounceNpcsInWorldEvent } from "./AnnounceNpcsInWorldEvent";
import type { AnnounceNpcDialogEvent } from "./AnnounceNpcDialogEvent";
import type { AnnounceSpawnPointUpdatedEvent } from "./AnnounceSpawnPointUpdatedEvent";
import type { AnnounceQuestLogEvent } from "./AnnounceQuestLogEvent";
import type { AnnounceFishingLineUpdatedEvent } from "./AnnounceFishingLineUpdatedEvent";
import type { IPackedMapEditedEvent } from "./AnnounceMapEditedEvent";

export interface ServerToClientEvents {
  /**
   * Sent when a `playerJoin` request is refused by the server (e.g. the uid in
   * the request does not match the authenticated user bound to the socket, or
   * the requested character does not belong to that user).
   */
  joinRejected: (event: { reason: string }) => void;
  myCharacters: (event: AnnounceMyCharactersEvent) => void;
  characterCreated: (event: AnnounceCharacterCreatedEvent) => void;
  characterUpdated: (event: AnnounceCharacterUpdatedEvent) => void;
  characterDeleted: (event: AnnounceCharacterDeletedEvent) => void;
  characterActionRejected: (event: AnnounceCharacterActionRejectedEvent) => void;
  playerJoinedServer: (event: AnnouncePlayerJoinedServerEvent) => void;
  playerJoinedWorld: (event: AnnouncePlayerJoinedWorldEvent) => void;
  playerLeft: (event: PlayerLeftEvent) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
  playerSpawnScheduled: (event: AnnouncePlayerSpawnScheduledEvent) => void;
  playerSpawned: (event: AnnouncePlayerSpawnedEvent) => void;
  playerStateUpdated: (event: PlayerStateUpdatedEvent) => void;
  mobStateUpdated: (event: AnnounceMobStateEvent) => void;
  mobDespawned: (event: AnnounceMobDespawnedEvent) => void;
  /**
   * Players and mobs that went out of range of this client's player: the
   * server stops sending where they are until they come back, so the client
   * forgets them (they are still in the world). To that one player only.
   */
  entitiesOutOfRange: (event: AnnounceEntitiesOutOfRangeEvent) => void;
  projectileSpawned: (event: AnnounceProjectileSpawnedEvent) => void;
  projectileRemoved: (event: AnnounceProjectileRemovedEvent) => void;
  entityDamaged: (event: AnnounceEntityDamagedEvent) => void;
  /** Healing landed on a player or mob (a healing orb burst, a self-heal). */
  entityHealed: (event: AnnounceEntityHealedEvent) => void;
  /**
   * A spell that works without a projectile took effect (a buff, an aura, a
   * strike round a point), for clients to show where it happened.
   */
  spellEffectPlayed: (event: AnnounceSpellEffectPlayedEvent) => void;
  blockPlaced: (event: AnnounceBlockPlacedEvent) => void;
  blockBroken: (event: AnnounceBlockBrokenEvent) => void;
  /**
   * A block changed in place: a crop grew, a bee hive filled, or a harvest
   * started one over (replace the cell's block with the one sent).
   */
  blockUpdated: (event: AnnounceBlockUpdatedEvent) => void;
  /** A player began breaking a block (draw the cracks, paced to its duration). */
  blockBreakingStarted: (event: AnnounceBlockBreakingStartedEvent) => void;
  /** A player gave up on a block before it broke (clear their cracks). */
  blockBreakingStopped: (event: AnnounceBlockBreakingStoppedEvent) => void;
  /**
   * The map editor changed many cells and tiles at once (a prefab set
   * down, a stroke of the terrain brush): cells emptied, blocks laid,
   * terrain tiles replaced — to the whole world, packed (blocks, heights
   * and cells as binary attachments; unpackMapEditedEvent gives back the
   * AnnounceMapEditedEvent). A client applies what falls in the chunks it
   * holds; the others bring the edit with them when they stream in.
   */
  mapEdited: (event: IPackedMapEditedEvent) => void;
  /** The recipient's own inventory, sent to them alone whenever it changes. */
  inventoryUpdated: (event: AnnounceInventoryUpdatedEvent) => void;
  /**
   * What a player wears, to the whole world whenever it changes (and, to a
   * player who just joined, one per player already there).
   */
  playerEquipmentUpdated: (event: AnnouncePlayerEquipmentUpdatedEvent) => void;
  /**
   * What a player holds in their hand, to the whole world whenever it
   * changes (and, to a player who just joined, one per player already there
   * holding something).
   */
  playerHeldItemUpdated: (event: AnnouncePlayerHeldItemUpdatedEvent) => void;
  /**
   * A player acted out an emote (see `@/Emotes`), to their whole world —
   * the performer included: clients play it on the character's rig, turned
   * the way the performer faced, and word it in the chat for onlookers
   * within sight.
   */
  playerEmoted: (event: AnnouncePlayerEmotedEvent) => void;
  /**
   * The recipient's own skill tree progress (experience and learned skills
   * per tree), sent to them alone on joining and whenever it changes.
   */
  skillsUpdated: (event: AnnounceSkillsUpdatedEvent) => void;
  droppedItemUpdated: (event: AnnounceDroppedItemUpdatedEvent) => void;
  droppedItemRemoved: (event: AnnounceDroppedItemRemovedEvent) => void;
  playerDetails: (event: ReportPlayerDetailsEvent) => void;
  /**
   * Everyone connected to the server — in a world or in the lobby — with
   * their character, admin flag and (unless they are unseen) the world they
   * are in. The answer to a `queryServerPlayerList`, and sent to every
   * connected socket shortly after anyone connects, joins or leaves a world,
   * or disconnects, so a list on screen stays current.
   */
  serverPlayerList: (event: AnnounceServerPlayerListEvent) => void;
  worldPlayerList: (event: AnnounceWorldPlayerListEvent) => void;
  chatMessage: (event: AnnounceChatMessageEvent) => void;
  /**
   * A whisper between two players (see `sendPrivateMessage`), to every
   * connection of the two of them alone. Clients show it in the chat as
   * from or to the other player, by whether `from` is themselves.
   */
  privateMessage: (event: AnnouncePrivateMessageEvent) => void;
  /**
   * Where the player stands with parties (see @/Parties): their party, or
   * null, and the invitations they have not answered. To every connection
   * of the player whenever either changes, and as the answer to a
   * `queryParty`; always whole.
   */
  partyUpdated: (event: AnnouncePartyUpdatedEvent) => void;
  /**
   * A message on the player's party's channel (see `sendPartyMessage`), to
   * every connection of every member alone.
   */
  partyMessage: (event: AnnouncePartyMessageEvent) => void;
  /**
   * Something that happened to the player's party — or an invitation to
   * one — for the chat to word (see @/Parties describePartyNotice).
   */
  partyNotice: (event: AnnouncePartyNoticeEvent) => void;
  /**
   * A message from the server itself rather than from a player (e.g. an
   * admin's announcement), sent to every connected socket, lobby included.
   * Clients show it in the chat prefixed with "[SERVER]".
   */
  serverMessage: (event: AnnounceServerMessageEvent) => void;
  /**
   * The server is shutting down: sent to every connected socket before its
   * worlds stop and save their players, after which the server disconnects
   * them ("io server disconnect"). Clients show the server shutdown screen.
   */
  serverShuttingDown: (event: AnnounceServerShuttingDownEvent) => void;
  timeSync: (sync: WorldTimeSyncEvent) => void;
  /**
   * In a dungeon world only: how far it has been cleared (monsters slain of
   * its roster, whether the way out is open). Sent to the world whenever it
   * changes, and to each player as they arrive.
   */
  dungeonStatus: (event: AnnounceDungeonStatusEvent) => void;
  /**
   * A player's place in the tutorial (the step they are on and, for a step
   * of knocking training dummies down, how many they have): to that player
   * only, in the tutorial world only — as they arrive and whenever it
   * changes.
   */
  tutorialStatus: (event: AnnounceTutorialStatusEvent) => void;
  /**
   * Every NPC standing in the world (see `@/Npcs`): to each player as they
   * arrive in a world that has any.
   */
  npcsInWorld: (event: AnnounceNpcsInWorldEvent) => void;
  /**
   * Where the player's conversation with an NPC stands (the node shown and
   * the replies offered, or null once it is over): to that player only.
   */
  npcDialog: (event: AnnounceNpcDialogEvent) => void;
  /**
   * Where the player wakes in their world, to them alone: the bed that is
   * their spawn point, or none — when they make a bed theirs, when a
   * respawn finds it gone, and on joining a world where they have one.
   */
  spawnPointUpdated: (event: AnnounceSpawnPointUpdatedEvent) => void;
  /**
   * The player's quest log, whole (see @/Quests), to that player alone: on
   * arriving in a world and whenever it changes.
   */
  questLog: (event: AnnounceQuestLogEvent) => void;
  /**
   * A player's fishing line changed (see `@/Fishing`), to everyone in their
   * world: cast, a fish biting or getting away, reeled in — with the catch —
   * snapped or dropped; on arriving, every line already out.
   */
  fishingLineUpdated: (event: AnnounceFishingLineUpdatedEvent) => void;
  /**
   * Sent to every socket in a world's room when an admin deletes that world.
   * The world no longer exists, so the client returns the player to the lobby.
   */
  worldDeleted: (event: AnnounceWorldDeletedEvent) => void;
  /**
   * Sent to a socket whose player is being moved into another world (admin
   * `swapWorld` command, or contact with a portal block). The client clears
   * its world-scoped stores and leaves-and-rejoins in place; the server
   * routes that join into the event's destination world.
   */
  worldSwapped: (event: AnnounceWorldSwappedEvent) => void;
  /**
   * Sent to the joining socket alone when the server places it into a world,
   * before it enters that world's rooms: the boundary between the previous
   * world's events and the joined world's in the socket's stream. The client
   * clears its world-scoped stores on it (see AnnounceWorldJoinedEvent).
   */
  worldJoined: (event: AnnounceWorldJoinedEvent) => void;
  /**
   * Chunks for the player alone (the ones pushed around them, or the ones
   * their queryTerrain asked for), packed: blocks, heights and the chunk
   * list as binary attachments — unpackTerrainPayload gives back the
   * OnLoadTerrainEvent.
   */
  terrainLoaded: (event: IPackedTerrainPayload) => void;
  serverConfig: (event: AnnounceServerConfigEvent) => void;
}
