// post-tick-broadcast.ts

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type {
  PlayerAppearanceDefinition,
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  AnnouncePlayerJoinedWorldEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/SocketEvents";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import gatherUpcomingSpawns from "./gather-upcoming-spawns";
import printVector from "@/utils/printCoordinates";
import {
  broadcastChunksTerrainData,
  gatherChunksAroundPlayer,
  gatherChunksForTerrainQuery,
} from "./broadcast-terrain-data";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { ChunkCoordinates, ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { TOnChunkTerrainGenerated } from "@lorahworld/common/TerrainMap";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import { getWorldDayLengthMs } from "@lorahworld/common/WorldTime";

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
  // terrain queries received from clients since the last tick
  terrainQueries: readonly QueryTerrainRequest[];
  // invoked whenever broadcasting requires generating a brand new chunk
  onChunkGenerated?: TOnChunkTerrainGenerated;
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

    broadcaster.playerSpawned({
      uid,
      type: "playerSpawned",
      spawn_location,
      world: world_id,
      spawn_time: state.server_tick,
      spawn_timestamp: timestamp,
    } satisfies AnnouncePlayerSpawnedEvent);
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

    broadcaster.playerSpawnScheduled({
      uid,
      type: "playerSpawnScheduled",
      world: world_id,
      spawn_location,
      spawn_time,
    } satisfies AnnouncePlayerSpawnScheduledEvent);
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
    };
    if (DEBUG_BROADCAST_PLAYER_POSITION) {
      logger.verbose(
        `Broadcasting player '${uid}' position at tick '${server_tick}': ${printVector(position)}`,
      );
    }
    broadcaster.playerMoved(event);
  }

  function broadcastPlayerHealthState(uid: string): void {
    const player_state = state.player_states[uid];
    if (player_state) {
      const event: PlayerStateUpdatedEvent = {
        type: "playerStateUpdated",
        uid,
        server_tick,
        health: player_state.health,
      };
      broadcaster.playerStateUpdated(event);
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
        return { uid, character_id, character_name };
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
    });
  }
  broadcastTime();

  for (const newPlayerUid of opts.justJoinedPlayers.values()) {
    broadcastNewPlayerJoinedWorldEvent(newPlayerUid);
  }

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

  // Terrain: players that joined or roamed into a new chunk need the chunks
  // around them; client terrain queries are answered in the same broadcast.
  // Chunks are deduplicated so each terrain definition is sent once per tick.
  const playersNeedingTerrain = new Set<string>([
    ...opts.justJoinedPlayers,
    ...opts.playersWhoChangedChunks,
  ]);
  const chunksToBroadcast = new Map<ChunkId, ChunkCoordinates>();
  for (const uid of playersNeedingTerrain) {
    for (const chunk of gatherChunksAroundPlayer({ state, config, uid })) {
      chunksToBroadcast.set(chunk.chunk_id, chunk);
    }
  }
  for (const query of opts.terrainQueries) {
    for (const chunk of gatherChunksForTerrainQuery({
      query,
      config,
      logger,
    })) {
      chunksToBroadcast.set(chunk.chunk_id, chunk);
    }
  }
  if (chunksToBroadcast.size > 0) {
    broadcastChunksTerrainData({
      broadcaster,
      chunks: chunksToBroadcast.values(),
      state,
      config,
      world_id,
      onChunkGenerated: opts.onChunkGenerated,
    });
  }
}
