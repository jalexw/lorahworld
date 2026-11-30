// post-tick-broadcast.ts

import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import { DEFAULT_PLAYER_FRICTION_MULTIPLIER } from "@lorahworld/common/physics";
import {
  dungeonStatusForState,
  getPlayerGameMode,
  getPlayerGameModeDefinition,
  snapshotPlayerStamina,
  type ILorahworldServerGameState,
  type TDungeonLogEntry,
  type TTutorialLogEntry,
  type TNpcLogEntry,
  type TEmoteLogEntry,
  type TSpawnPointLogEntry,
  type TQuestLogEntry,
  type TFishingLogEntry,
} from "@lorahworld/common/GameState";
import {
  getDungeonObjectiveDefinition,
  getDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import type {
  PlayerAppearanceDefinition,
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  AnnouncePlayerJoinedWorldEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
  AnnounceMobStateEvent,
} from "@lorahworld/common/SocketEvents";
import { getMobTypeDefinition, isMobShorn, type TCombatLogEntry } from "@lorahworld/common/Combat";
import type { TBlockEditLogEntry } from "@lorahworld/common/Blocks";
import { createTutorialBroadcasts } from "./broadcast-tutorial";
import { createNpcBroadcasts } from "./broadcast-npcs";
import { broadcastEmoteLog } from "./broadcast-emotes";
import { broadcastSpawnPointLog } from "./broadcast-spawn-points";
import { broadcastQuestLog } from "./broadcast-quests";
import { broadcastFishingLog, greetFishingArrival } from "./broadcast-fishing";
import type {
  ServerDroppedItemState,
  TInventoryLogEntry,
} from "@lorahworld/common/Inventory";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import gatherUpcomingSpawns from "./gather-upcoming-spawns";
import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";
import printVector from "@/utils/printCoordinates";
import streamTerrain from "./stream-terrain";
import type { TerrainQueryQueue } from "./terrain-queries";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { TOnChunkTerrainGenerated } from "@lorahworld/common/TerrainMap";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import { getWorldDayLengthMs } from "@lorahworld/common/WorldTime";
import { measurePerfSpan } from "@lorahworld/common/Perf";
import { DEFAULT_GAME_MODE_ID } from "@lorahworld/common/GameModes";

export interface IPostTickBroadcastOptions {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  // Unix timestamp (ms) the world's clock started at; world time is real time
  // elapsed since this epoch.
  world_time_epoch_ms: number;
  timestamp: number;
  logger: ILogger;

  // set of uids of players that joined the game server this tick
  justJoinedPlayers: Set<string>;
  // set of uids of players that were spawned into the game this tick
  justSpawnedPlayers: Set<string>;
  // set of uids of players that were removed from the game this tick
  justRemovedPlayers: Set<string>;
  // set of uids of players whose position crossed into a new chunk this
  // tick (includes players whose position appeared for the first time)
  playersWhoChangedChunks: Set<string>;
  // the chunk each player stood in before this tick (players with no
  // position then are absent): a crossing only pushes the chunks entering
  // range; absent = the whole square
  previousChunkIds?: ReadonlyMap<string, ChunkId>;
  // terrain queries received from clients since the last tick (uid-stamped
  // and admin-resolved by the socket layer)
  terrainQueries: readonly StampedQueryTerrainRequest[];
  // the chunks earlier ticks' queries still owe (the game loop's, kept
  // across ticks); unset = a fresh queue
  terrainQueryQueue?: TerrainQueryQueue;
  // milliseconds this tick may spend answering queries; unset = answer
  // everything owed this tick
  terrainQueryBudgetMs?: number;
  // invoked whenever broadcasting requires generating a brand new chunk
  onChunkGenerated?: TOnChunkTerrainGenerated;
  // combat happenings from this tick (damage, projectiles, mob deaths)
  combatLog: readonly TCombatLogEntry[];
  // blocks placed/broken by players this tick, and breaks begun/abandoned
  blockEdits: readonly TBlockEditLogEntry[];
  // inventories that changed and dropped items that moved / vanished this
  // tick
  inventoryLog: readonly TInventoryLogEntry[];
  // dungeon happenings this tick (a dungeon's progress, rifts opening and
  // closing, lines for the chat); absent = none
  dungeonLog?: readonly TDungeonLogEntry[];
  // tutorial happenings this tick (players finishing a step or knocking a
  // training dummy down, lines for their chat); absent = none
  tutorialLog?: readonly TTutorialLogEntry[];
  // conversations with NPCs this tick (nodes shown, talks ended); absent =
  // none
  npcLog?: readonly TNpcLogEntry[];
  // emotes players acted out this tick; absent = none
  emoteLog?: readonly TEmoteLogEntry[];
  // players' spawn points made, lost or restored this tick; absent = none
  spawnPointLog?: readonly TSpawnPointLogEntry[];
  // fishing lines cast, biting, reeled in or lost this tick; absent = none
  fishingLog?: readonly TFishingLogEntry[];
  // quest logs changed and quest lines for players' chat this tick (joins
  // log one for each arrival); absent = none
  questLog?: readonly TQuestLogEntry[];
  // the terrain generator the world is stored with (optional; defaults to
  // config.default_terrain_generator)
  terrain_generator?: string;
}

function didPlayerCountChangeThisTick({
  justJoinedPlayers,
  justRemovedPlayers,
}: Pick<
  IPostTickBroadcastOptions,
  "justJoinedPlayers" | "justRemovedPlayers"
>): boolean {
  if (justJoinedPlayers.size !== 0 || justRemovedPlayers.size !== 0) {
    return true;
  }
  return false;
}

const DEBUG_BROADCAST_PLAYER_POSITION = false as const satisfies boolean;

export default function postTickBroadcast({
  broadcaster,
  state,
  config,
  world_id,
  world_time_epoch_ms,
  timestamp,
  ...opts
}: IPostTickBroadcastOptions): void {
  const server_tick: number = state.server_tick;
  const server_timestamp: number = Date.now();
  const logger: ILogger = opts.logger;

  /**
   * Who may hear where a player is: the whole world (undefined), or only
   * the player themselves when nobody else may see them (a spectator).
   */
  function whereaboutsAudience(uid: string): string | undefined {
    return getPlayerGameModeDefinition(state, uid).visible ? undefined : uid;
  }

  function broadcastNewPlayerJoinedWorldEvent(uid: string): void {
    logger.verbose(`Emitting event for new player joining the server: '${uid}'`);

    const character_id: string | null | undefined = state.player_character_ids[uid];
    if (!character_id) {
      throw new Error(
        `Failed to load character id for player: '${uid}'`,
      );
    }

    const character_name: string | null | undefined = state.player_character_names[uid];
    if (!character_name) {
      throw new Error(
        `Failed to load character name for player: '${uid}'`,
      );
    }

    const appearance: PlayerAppearanceDefinition | null | undefined = state.player_appearances[uid];
    if (!appearance) {
      throw new Error(
        `Failed to load player appearance definition for player: '${uid}'`,
      );
    }
    broadcaster.playerJoinedWorld({
      character_id,
      character_name,
      appearance,
      uid,
      type: "playerJoinedWorld",
    } satisfies AnnouncePlayerJoinedWorldEvent);
  }

  function broadcastPlayerSpawnedEvent(uid: string): void {
    logger.verbose(`Emitting event for player '${uid}' spawning into game...`);
    const spawn_location = state.player_spawn_locations[uid];
    if (!spawn_location) {
      throw new Error(
        `Failed to load spawn location for player: '${uid}'`,
      );
    }

    broadcaster.playerSpawned(
      {
        uid,
        type: "playerSpawned",
        spawn_location,
        world: world_id,
        spawn_time: state.server_tick,
        spawn_timestamp: timestamp,
      } satisfies AnnouncePlayerSpawnedEvent,
      whereaboutsAudience(uid),
    );
  }

  function broadcastPlayerSpawnScheduledEvent(uid: string): void {
    // Load time user is scheduled to spawn at
    const spawn_time = state.player_scheduled_spawns[uid];
    if (!spawn_time) {
      throw new Error(`Failed to load spawn time for player: '${uid}'`);
    }

    logger.verbose(
      `Emitting event for a spawn time for player '${uid}' being scheduled for server tick '${spawn_time}' (current tick: '${state.server_tick}')...`,
    );

    // Load location to spawn user at
    const spawn_location: [number, number, number] | undefined =
      state.player_spawn_locations[uid];
    if (!spawn_location) {
      logger.error(
        `Failed to load spawn location for player '${uid}'-- despite them allegedly just having a spawn scheduled!?`,
      );
      throw new Error(
        `Failed to load spawn location for player with scheduled spawn!`,
      );
    }

    broadcaster.playerSpawnScheduled(
      {
        uid,
        type: "playerSpawnScheduled",
        world: world_id,
        spawn_location,
        spawn_time,
      } satisfies AnnouncePlayerSpawnScheduledEvent,
      whereaboutsAudience(uid),
    );
  }

  function broadcastPlayerPosition(uid: string): void {
    if (!uid || !state.player_positions[uid]) {
      return;
    }
    const movementData = state.player_positions[uid];
    const position = movementData.position;
    const velocity = movementData.velocity;
    const event: PlayerMovementEvent = {
      type: "playerMoved",
      position,
      velocity,
      world: world_id,
      uid,
      server_tick,
      server_timestamp: timestamp,
      last_input_sequence: movementData.last_input_sequence ?? 0,
      crouching: movementData.crouching ?? false,
      swimming: movementData.swimming ?? false,
      sprinting: movementData.sprinting ?? false,
      // As of the acknowledged input, for the client to reconcile its
      // predicted stamina to (and for the HUD's stamina bar)
      ...snapshotPlayerStamina(state, uid),
    };
    if (DEBUG_BROADCAST_PLAYER_POSITION) {
      logger.verbose(
        `Broadcasting player '${uid}' position at tick '${server_tick}': ${printVector(position)}`,
      );
    }
    // Nobody learns where an unseen player (a spectator) is but themselves
    broadcaster.playerMoved(event, whereaboutsAudience(uid));
  }

  function broadcastPlayerHealthState(uid: string): void {
    const player_state = state.player_states[uid];
    if (player_state) {
      const game_mode = getPlayerGameMode(state, uid);
      const event: PlayerStateUpdatedEvent = {
        type: "playerStateUpdated",
        uid,
        server_tick,
        health: player_state.health,
        max_health: player_state.max_health,
        mana: player_state.mana,
        max_mana: player_state.max_mana,
        // Every joined player has a stat block; the default stands in for
        // the window between a leave being processed and the state pruned
        stats: state.player_stats[uid] ?? createDefaultPlayerStats(),
        // Neutral unless a spell/ability has scaled this player's friction
        friction_multiplier:
          player_state.friction_multiplier ??
          DEFAULT_PLAYER_FRICTION_MULTIPLIER,
        // Only while food is still mending them, so the HUD can show it
        ...(player_state.health_regen && player_state.health_regen.remaining > 0
          ? { health_regen_remaining: player_state.health_regen.remaining }
          : {}),
        // Only while holding (or getting back) their breath, for the HUD
        ...(player_state.breath !== undefined ? { breath: player_state.breath } : {}),
        // Only while under a spell: the HUD shows them, prediction moves
        // with the movement ones
        ...(player_state.status_effects && player_state.status_effects.length > 0
          ? {
              status_effects: player_state.status_effects.map((effect) => ({
                effect_id: effect.effect_id,
                expires_tick: effect.expires_tick,
                ...(effect.magnitude !== undefined ? { magnitude: effect.magnitude } : {}),
              })),
            }
          : {}),
        // Only outside survival: every client hides an unseen player, and
        // their own predicts with the mode's movement
        ...(game_mode !== DEFAULT_GAME_MODE_ID ? { game_mode } : {}),
      };
      broadcaster.playerStateUpdated(event);
    }
  }

  function broadcastMobStates(): void {
    for (const mob of Object.values(state.mobs)) {
      const event: AnnounceMobStateEvent = {
        type: "mobStateUpdated",
        world: world_id,
        mob_id: mob.mob_id,
        mob_type_id: mob.mob_type_id,
        ...(mob.variant_id !== undefined ? { variant_id: mob.variant_id } : {}),
        position: mob.position,
        velocity: mob.velocity,
        health: mob.health,
        max_health: getMobTypeDefinition(mob.mob_type_id).max_health,
        facing_yaw: mob.facing_yaw,
        ...(mob.status_effects && mob.status_effects.length > 0
          ? { status_effects: mob.status_effects.map((effect) => effect.effect_id) }
          : {}),
        // A sheep shorn of its fleece, until it grows back
        ...(isMobShorn(mob, server_tick) ? { shorn: true as const } : {}),
        server_tick,
        server_timestamp: timestamp,
      };
      broadcaster.mobStateUpdated(event);
    }
  }

  // A player's skill progress, read from the final state, to their own
  // room — however many times it changed this tick, one snapshot
  const skillsSent = new Set<string>();
  function broadcastSkillsSnapshot(uid: string): void {
    const skills = state.player_skills[uid];
    if (skillsSent.has(uid) || !skills) {
      return; // already sent, or left this tick
    }
    skillsSent.add(uid);
    broadcaster.skillsUpdated(
      {
        type: "skillsUpdated",
        world: world_id,
        uid,
        skills,
        server_tick,
      },
      uid,
    );
  }

  // Combat log entries carry only what the builder knew; the world id, tick,
  // and wall-clock timestamp are stamped here at broadcast time.
  function broadcastCombatLog(entries: readonly TCombatLogEntry[]): void {
    for (const entry of entries) {
      switch (entry.kind) {
        case "projectileSpawned":
          broadcaster.projectileSpawned({
            type: "projectileSpawned",
            world: world_id,
            projectile_id: entry.projectile.projectile_id,
            projectile_type_id: entry.projectile.projectile_type_id,
            owner: entry.projectile.owner,
            position: entry.projectile.position,
            velocity: entry.projectile.velocity,
            // Only projectiles that arc (arrows) carry it
            ...(entry.projectile.gravity
              ? { gravity: entry.projectile.gravity }
              : {}),
            // Only projectiles drawn at another size (an ember, a meteor)
            ...(entry.projectile.scale !== undefined && entry.projectile.scale !== 1
              ? { scale: entry.projectile.scale }
              : {}),
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        case "projectileRemoved":
          broadcaster.projectileRemoved({
            type: "projectileRemoved",
            world: world_id,
            projectile_id: entry.projectile_id,
            position: entry.position,
            reason: entry.reason,
            server_tick,
          });
          continue;
        case "entityDamaged":
          broadcaster.entityDamaged({
            type: "entityDamaged",
            world: world_id,
            target: entry.target,
            source: entry.source,
            amount: entry.amount,
            position: entry.position,
            server_tick,
          });
          continue;
        case "entityHealed":
          broadcaster.entityHealed({
            type: "entityHealed",
            world: world_id,
            target: entry.target,
            source: entry.source,
            amount: entry.amount,
            position: entry.position,
            server_tick,
          });
          continue;
        case "spellEffect":
          broadcaster.spellEffectPlayed({
            type: "spellEffectPlayed",
            world: world_id,
            spell_id: entry.spell_id,
            caster: entry.caster,
            position: entry.position,
            radius: entry.radius,
            targets: entry.targets,
            ...(entry.path ? { path: entry.path } : {}),
            server_tick,
          });
          continue;
        case "mobDespawned":
          broadcaster.mobDespawned({
            type: "mobDespawned",
            world: world_id,
            mob_id: entry.mob_id,
            mob_type_id: entry.mob_type_id,
            position: entry.position,
            reason: entry.reason,
            server_tick,
          });
          continue;
        case "skillsUpdated":
          broadcastSkillsSnapshot(entry.uid);
          continue;
        default: {
          const _exhaustive: never = entry;
          void _exhaustive;
        }
      }
    }
  }

  function broadcastPlayersList(): void {
    broadcaster.worldPlayerList({
      type: "worldPlayerList",
      server_tick,
      server_timestamp,
      world: world_id,
      players: state.users.map(uid => {
        const character_id: string | null | undefined = state.player_character_ids[uid];
        if (!character_id) {
          throw new Error(`Failed to load character id for player: '${uid}'`);
        }
        const character_name: string | null | undefined = state.player_character_names[uid];
        if (!character_name) {
          throw new Error(`Failed to load character name for player: '${uid}'`);
        }
        const character_appearance: PlayerAppearanceDefinition | null | undefined =
          state.player_appearances[uid];
        if (!character_appearance) {
          throw new Error(`Failed to load appearance for player: '${uid}'`);
        }
        return { uid, character_id, character_name, character_appearance };
      }),
    });
    return;
  }
  if (
    didPlayerCountChangeThisTick({
      justRemovedPlayers: opts.justRemovedPlayers,
      justJoinedPlayers: opts.justJoinedPlayers,
    }) satisfies boolean
  ) {
    broadcastPlayersList();
  }

  function broadcastTime(): void {
    broadcaster.timeSync({
      type: "timeSync",
      server_tick,
      server_time: timestamp,
      world: world_id,
      // Clamped so a freshly created world (epoch written a moment ago) can
      // never report a negative world time.
      world_time: Math.max(0, timestamp - world_time_epoch_ms),
      day_length: getWorldDayLengthMs(config),
      // The world's friction rides along so clients predict with the values
      // the server simulates with (fresh on join, after a swap, or a retune)
      ground_friction: state.ground_friction,
      air_friction: state.air_friction,
      // ...as do the atmosphere and live weather the client draws from
      atmosphere: state.atmosphere,
      weather: state.weather,
      // ...and whether players may build, so clients never try where not
      building: state.building,
    });
  }
  broadcastTime();

  for (const newPlayerUid of opts.justJoinedPlayers.values()) {
    broadcastNewPlayerJoinedWorldEvent(newPlayerUid);
  }

  measurePerfSpan("broadcast.players", (): void => {
    if (typeof state.player_positions === "object" && !!state.player_positions) {
      for (const player of Object.values(state.player_positions)) {
        broadcastPlayerPosition(player.uid);
      }
    }

    if (typeof state.player_states === "object" && !!state.player_states) {
      for (const player of Object.values(state.player_states)) {
        broadcastPlayerHealthState(player.uid);
      }
    }
  });

  // Block edits carry only what the builder knew; world id, tick, and
  // wall-clock timestamp are stamped here, exactly like the combat log.
  function broadcastBlockEdits(entries: readonly TBlockEditLogEntry[]): void {
    for (const entry of entries) {
      switch (entry.kind) {
        case "blockPlaced":
          broadcaster.blockPlaced({
            type: "blockPlaced",
            world: world_id,
            block: entry.block,
            by_uid: entry.by_uid,
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        case "blockBroken":
          broadcaster.blockBroken({
            type: "blockBroken",
            world: world_id,
            position: entry.position,
            by_uid: entry.by_uid,
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        case "blockUpdated":
          broadcaster.blockUpdated({
            type: "blockUpdated",
            world: world_id,
            block: entry.block,
            by_uid: entry.by_uid,
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        case "blockBreakingStarted":
          broadcaster.blockBreakingStarted({
            type: "blockBreakingStarted",
            world: world_id,
            position: entry.position,
            by_uid: entry.by_uid,
            duration_seconds: entry.duration_seconds,
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        case "blockBreakingStopped":
          broadcaster.blockBreakingStopped({
            type: "blockBreakingStopped",
            world: world_id,
            position: entry.position,
            by_uid: entry.by_uid,
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        case "mapEdited":
          broadcaster.mapEdited({
            type: "mapEdited",
            world: world_id,
            by_uid: entry.by_uid,
            broken: entry.broken,
            placed: entry.placed,
            terrain: entry.terrain.map(({ terrain }) => terrain),
            terrain_chunks: entry.terrain.map(({ chunk }) => chunk),
            server_tick,
            server_timestamp: timestamp,
          });
          continue;
        default: {
          const _exhaustive: never = entry;
          void _exhaustive;
        }
      }
    }
  }

  // Inventory log entries name *what* changed; the current inventory or
  // dropped item is read out of the final state here, so however many times
  // one inventory changed this tick its owner gets a single snapshot (and a
  // drop that appeared and was collected within the tick is only reported
  // as removed).
  function broadcastInventoryLog(entries: readonly TInventoryLogEntry[]): void {
    const inventoriesSent = new Set<string>();
    const equipmentSent = new Set<string>();
    const heldItemsSent = new Set<string>();
    const droppedItemsSent = new Set<string>();
    for (const entry of entries) {
      switch (entry.kind) {
        case "inventoryUpdated": {
          if (inventoriesSent.has(entry.uid)) {
            continue;
          }
          inventoriesSent.add(entry.uid);
          broadcastInventorySnapshot(entry.uid);
          continue;
        }
        case "equipmentUpdated": {
          // One snapshot per (wearer, audience) a tick: the world hears
          // about a wearer once, and a joiner is caught up on each wearer
          // once
          const key: string = `${entry.uid}\n${entry.to_uid ?? ""}`;
          if (equipmentSent.has(key)) {
            continue;
          }
          equipmentSent.add(key);
          broadcastEquipmentSnapshot(entry.uid, entry.to_uid);
          continue;
        }
        case "heldItemUpdated": {
          // Likewise one per (holder, audience) a tick, read from the final state
          const key: string = `${entry.uid}\n${entry.to_uid ?? ""}`;
          if (heldItemsSent.has(key)) {
            continue;
          }
          heldItemsSent.add(key);
          broadcastHeldItemSnapshot(entry.uid, entry.to_uid);
          continue;
        }
        case "droppedItemUpdated": {
          if (droppedItemsSent.has(entry.dropped_item_id)) {
            continue;
          }
          droppedItemsSent.add(entry.dropped_item_id);
          const dropped = state.dropped_items[entry.dropped_item_id];
          if (dropped) {
            broadcastDroppedItemSnapshot(dropped);
          }
          continue;
        }
        case "droppedItemRemoved":
          broadcaster.droppedItemRemoved({
            type: "droppedItemRemoved",
            world: world_id,
            dropped_item_id: entry.dropped_item_id,
            position: entry.position,
            reason: entry.reason,
            ...(entry.picked_up_by_uid !== undefined
              ? { picked_up_by_uid: entry.picked_up_by_uid }
              : {}),
            server_tick,
          });
          continue;
        default: {
          const _exhaustive: never = entry;
          void _exhaustive;
        }
      }
    }
  }

  function broadcastInventorySnapshot(uid: string): void {
    const inventory = state.player_inventories[uid];
    if (!inventory) {
      return; // left this tick
    }
    broadcaster.inventoryUpdated(
      {
        type: "inventoryUpdated",
        world: world_id,
        uid,
        slots: inventory.slots,
        server_tick,
      },
      uid,
    );
  }

  function broadcastEquipmentSnapshot(uid: string, to_uid?: string): void {
    const equipment = state.player_equipment[uid];
    if (!equipment) {
      return; // left this tick
    }
    broadcaster.playerEquipmentUpdated(
      {
        type: "playerEquipmentUpdated",
        world: world_id,
        uid,
        equipment,
        server_tick,
      },
      to_uid,
    );
  }

  function broadcastHeldItemSnapshot(uid: string, to_uid?: string): void {
    const held = state.player_held_items?.[uid];
    if (!held) {
      return; // left this tick
    }
    broadcaster.playerHeldItemUpdated(
      {
        type: "playerHeldItemUpdated",
        world: world_id,
        uid,
        item_type_id: held.item_type_id,
        server_tick,
      },
      to_uid,
    );
  }

  function broadcastDroppedItemSnapshot(
    dropped: ServerDroppedItemState,
    to_uid?: string,
  ): void {
    broadcaster.droppedItemUpdated(
      {
        type: "droppedItemUpdated",
        world: world_id,
        dropped_item: dropped,
        server_tick,
        server_timestamp: timestamp,
      },
      to_uid,
    );
  }

  /** The dungeon's progress, to one arriving player or the whole world. */
  function broadcastDungeonStatus(to_uid?: string): void {
    const status = dungeonStatusForState(state);
    if (!status || !state.dungeon) {
      return;
    }
    broadcaster.dungeonStatus(
      {
        type: "dungeonStatus",
        world: world_id,
        dungeon_type_id: state.dungeon.dungeon_type_id,
        ...status,
        server_tick,
        server_timestamp: timestamp,
      },
      to_uid,
    );
  }

  /**
   * Chat lines the dungeon steps wrote, and the dungeon's progress to the
   * world whenever it changed (once a tick, however many monsters fell).
   */
  function broadcastDungeonLog(entries: readonly TDungeonLogEntry[]): void {
    let progressed = false;
    for (const entry of entries) {
      if (entry.kind === "dungeonProgress") {
        progressed = true;
      } else if (entry.kind === "worldMessage") {
        const event = { type: "serverMessage", server_timestamp: timestamp, message: entry.message } as const;
        if (entry.to_uids) {
          for (const uid of entry.to_uids) {
            broadcaster.serverMessage(event, uid);
          }
        } else {
          broadcaster.serverMessage(event);
        }
      }
    }
    if (progressed) {
      broadcastDungeonStatus();
    }
  }

  /** Greet a player arriving in a dungeon: where they are, and what to do. */
  function greetDungeonArrival(uid: string): void {
    const status = dungeonStatusForState(state);
    if (!status || !state.dungeon) {
      return;
    }
    const name: string = getDungeonTypeDefinition(state.dungeon.dungeon_type_id).display_name;
    const message: string = status.cleared
      ? `You have entered ${name}. It has been cleared — the rift back out stands open.`
      : `You have entered ${name}. ${getDungeonObjectiveDefinition(status.objective_id).describeGoal(status.targets_remaining)}`;
    broadcaster.serverMessage({ type: "serverMessage", server_timestamp: timestamp, message }, uid);
    broadcastDungeonStatus(uid);
  }

  const tutorialBroadcasts = createTutorialBroadcasts({
    broadcaster,
    state,
    world_id,
    server_tick,
    timestamp,
  });

  const npcBroadcasts = createNpcBroadcasts({ broadcaster, state, world_id, server_tick });

  measurePerfSpan("broadcast.mobs", broadcastMobStates);
  measurePerfSpan("broadcast.logs", (): void => {
    broadcastCombatLog(opts.combatLog);
    broadcastBlockEdits(opts.blockEdits);
    broadcastInventoryLog(opts.inventoryLog);
    broadcastDungeonLog(opts.dungeonLog ?? []);
    tutorialBroadcasts.broadcastTutorialLog(opts.tutorialLog ?? []);
    npcBroadcasts.broadcastNpcLog(opts.npcLog ?? []);
    broadcastEmoteLog(
      { broadcaster, users: state.users, world_id, server_tick },
      opts.emoteLog ?? [],
    );
    broadcastSpawnPointLog(
      { broadcaster, users: state.users, world_id, server_tick },
      opts.spawnPointLog ?? [],
    );
    broadcastFishingLog(
      { broadcaster, users: state.users, world_id, server_tick },
      opts.fishingLog ?? [],
    );
    broadcastQuestLog({ broadcaster, state, world_id, server_tick, timestamp }, opts.questLog ?? []);
  });

  // A player who just joined has never heard of the drops already lying
  // around: catch them up with a snapshot of each, to their own room — and
  // tell them where their own skill trees stand, and who stands about.
  for (const uid of opts.justJoinedPlayers) {
    for (const dropped of Object.values(state.dropped_items)) {
      broadcastDroppedItemSnapshot(dropped, uid);
    }
    broadcastSkillsSnapshot(uid);
    greetDungeonArrival(uid);
    tutorialBroadcasts.greetTutorialArrival(uid);
    npcBroadcasts.greetNpcArrival(uid);
    greetFishingArrival({ broadcaster, users: state.users, world_id, server_tick }, state, uid);
  }

  for (const playerSpawnedThisTick of opts.justSpawnedPlayers.values()) {
    console.assert(
      state.player_spawn_locations[playerSpawnedThisTick],
      "Expected a spawn location to be set if player was spawned this tick!",
    );
    console.assert(
      state.player_scheduled_spawns[playerSpawnedThisTick],
      "Expected a spawn time to be set if player was spawned this tick!",
    );
    broadcastPlayerSpawnedEvent(playerSpawnedThisTick);
  }

  const upcomingSpawns: Set<string> = gatherUpcomingSpawns(state);
  for (const upcomingSpawn of upcomingSpawns.values()) {
    broadcastPlayerSpawnScheduledEvent(upcomingSpawn);
  }

  // Terrain: pushes around players who joined or crossed into a new chunk,
  // and client queries answered within the tick's budget (stream-terrain.ts)
  streamTerrain({
    broadcaster,
    state,
    config,
    world_id,
    logger,
    terrain_generator: opts.terrain_generator,
    onChunkGenerated: opts.onChunkGenerated,
    justJoinedPlayers: opts.justJoinedPlayers,
    justRemovedPlayers: opts.justRemovedPlayers,
    playersWhoChangedChunks: opts.playersWhoChangedChunks,
    previousChunkIds: opts.previousChunkIds,
    terrainQueries: opts.terrainQueries,
    queryQueue: opts.terrainQueryQueue,
    queryBudgetMs: opts.terrainQueryBudgetMs,
  });
}
