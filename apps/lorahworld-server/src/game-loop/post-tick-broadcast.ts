// post-tick-broadcast.ts

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/JoinGameRequest";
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

export interface IPostTickBroadcastOptions {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  timestamp: number;
  logger: ILogger;

  // set of usernames of players that joined the game server this tick
  justJoinedPlayers: Set<string>;
  // set of usernames of players that were spawned into the game this tick
  justSpawnedPlayers: Set<string>;
  // set of usernames of players that were removed from the game this tick
  justRemovedPlayers: Set<string>;
  // set of usernames of players whose position crossed into a new chunk this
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
  timestamp,
  ...opts
}: IPostTickBroadcastOptions): void {
  const server_time: number = state.server_time;
  const logger: ILogger = opts.logger;

  function broadcastNewPlayerJoinedEvent(username: string): void {
    logger.verbose(`Emitting event for new player joining the server: '${username}'`);
    const appearance = state.player_appearances[username];
    if (!appearance) {
      throw new Error(
        `Failed to load player appearance definition for player: '${username}'`,
      );
    }
    broadcaster.playerJoined({
      username,
      appearance,
      type: "playerJoined",
    } satisfies AnnouncePlayerJoinedEvent);
  }

  function broadcastPlayerSpawnedEvent(username: string): void {
    logger.verbose(`Emitting event for player '${username}' spawning into game...`);
    const spawn_location = state.player_spawn_locations[username];
    if (!spawn_location) {
      throw new Error(
        `Failed to load spawn location for player: '${username}'`,
      );
    }

    broadcaster.playerSpawned({
      username,
      type: "playerSpawned",
      spawn_location,
      spawn_time: state.server_time,
      spawn_timestamp: timestamp,
    } satisfies AnnouncePlayerSpawnedEvent);
  }

  function broadcastPlayerSpawnScheduledEvent(username: string): void {
    // Load time user is scheduled to spawn at
    const spawn_time = state.player_scheduled_spawns[username];
    if (!spawn_time) {
      throw new Error(`Failed to load spawn time for player: '${username}'`);
    }

    logger.verbose(
      `Emitting event for a spawn time for player '${username}' being scheduled for server tick '${spawn_time}' (current tick: '${state.server_time}')...`,
    );

    // Load location to spawn user at
    const spawn_location: [number, number, number] | undefined =
      state.player_spawn_locations[username];
    if (!spawn_location) {
      logger.error(
        `Failed to load spawn location for player '${username}'-- despite them allegedly just having a spawn scheduled!?`,
      );
      throw new Error(
        `Failed to load spawn location for player with scheduled spawn!`,
      );
    }

    broadcaster.playerSpawnScheduled({
      username,
      type: "playerSpawnScheduled",
      spawn_location,
      spawn_time,
    } satisfies AnnouncePlayerSpawnScheduledEvent);
  }

  function broadcastPlayerPosition(username: string): void {
    if (!username || !state.player_positions[username]) {
      return;
    }
    const movementData = state.player_positions[username];
    const position = movementData.position;
    const velocity = movementData.velocity;
    const event: PlayerMovementEvent = {
      type: "playerMoved",
      position,
      velocity,
      username,
      server_tick: server_time,
      server_timestamp: timestamp,
      last_input_sequence: movementData.last_input_sequence ?? 0,
    };
    if (DEBUG_BROADCAST_PLAYER_POSITION) {
      logger.verbose(
        `Broadcasting player '${username}' position at time '${server_time}': ${printVector(position)}`,
      );
    }
    broadcaster.playerMoved(event);
  }

  function broadcastPlayerHealthState(username: string): void {
    const player_state = state.player_states[username];
    if (player_state) {
      const event: PlayerStateUpdatedEvent = {
        type: "playerStateUpdated",
        username,
        server_tick: server_time,
        health: player_state.health,
      };
      broadcaster.playerStateUpdated(event);
    }
  }

  function broadcastPlayersList(): void {
    broadcaster.playerList({
      type: "playerList",
      server_tick: server_time,
      players: state.users,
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
      serverTick: server_time,
      serverTime: timestamp,
    });
  }
  broadcastTime();

  for (const newPlayerUsername of opts.justJoinedPlayers.values()) {
    broadcastNewPlayerJoinedEvent(newPlayerUsername);
  }

  if (typeof state.player_positions === "object" && !!state.player_positions) {
    for (const player of Object.values(state.player_positions)) {
      broadcastPlayerPosition(player.username);
    }
  }

  if (typeof state.player_states === "object" && !!state.player_states) {
    for (const player of Object.values(state.player_states)) {
      broadcastPlayerHealthState(player.username);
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
  for (const username of playersNeedingTerrain) {
    for (const chunk of gatherChunksAroundPlayer({ state, config, username })) {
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
      onChunkGenerated: opts.onChunkGenerated,
    });
  }
}
