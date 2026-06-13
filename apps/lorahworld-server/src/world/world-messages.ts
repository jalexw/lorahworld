// world-messages.ts
//
// The message protocol exchanged between the main thread and a per-world game
// loop worker thread. Every payload here must be structured-clone-safe (plain
// objects/arrays/primitives) because it crosses a worker boundary via
// postMessage.

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { IWorldTerrainData } from "@lorahworld/common/TerrainMap";
import type {
  JoinGameRequest,
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type {
  QueryTerrainRequest,
  OnLoadTerrainEvent,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  TimeSyncEvent,
  AnnouncePlayerListEvent,
  PlayerLeftEvent,
} from "@lorahworld/common/SocketEvents";

// ---------------------------------------------------------------------------
// Main thread -> Worker
// ---------------------------------------------------------------------------

/** Sent once, immediately after the worker is created, to start its loop. */
export interface IWorldInitMessage {
  type: "init";
  config: LorahworldServerConfig;
  terrain: IWorldTerrainData;
}

/** A single client input forwarded to the world's game loop queues. */
export type TWorldInputMessage =
  | { type: "input"; kind: "join"; req: JoinGameRequest }
  | { type: "input"; kind: "move"; input: ClientControlsInput }
  | { type: "input"; kind: "leave"; username: string }
  | { type: "input"; kind: "queryTerrain"; query: QueryTerrainRequest };

/** Asks the worker to stop its loop gracefully and acknowledge with "stopped". */
export interface IWorldShutdownMessage {
  type: "shutdown";
}

export type TMainToWorkerMessage =
  | IWorldInitMessage
  | TWorldInputMessage
  | IWorldShutdownMessage;

// ---------------------------------------------------------------------------
// Worker -> Main thread
// ---------------------------------------------------------------------------

/**
 * An outbound game event. `payload` is exactly the object the main thread will
 * pass to `server.to(room).emit(event, payload)`, so the relay needs no extra
 * mapping. Modeled as a discriminated union so the relay is exhaustive and
 * type-safe.
 */
export type TWorldBroadcastMessage =
  | { type: "broadcast"; event: "timeSync"; payload: TimeSyncEvent }
  | { type: "broadcast"; event: "playerJoined"; payload: AnnouncePlayerJoinedEvent }
  | { type: "broadcast"; event: "playerMoved"; payload: PlayerMovementEvent }
  | { type: "broadcast"; event: "playerLeft"; payload: PlayerLeftEvent }
  | { type: "broadcast"; event: "playerList"; payload: AnnouncePlayerListEvent }
  | { type: "broadcast"; event: "playerSpawned"; payload: AnnouncePlayerSpawnedEvent }
  | {
      type: "broadcast";
      event: "playerSpawnScheduled";
      payload: AnnouncePlayerSpawnScheduledEvent;
    }
  | { type: "broadcast"; event: "playerStateUpdated"; payload: PlayerStateUpdatedEvent }
  | { type: "broadcast"; event: "terrainLoaded"; payload: OnLoadTerrainEvent };

/**
 * A freshly generated chunk to persist. `ChunkCoordinates` is a class with
 * getters, which does not survive structured clone, so we send the plain
 * coordinate fields and rebuild the instance on the main thread.
 */
export interface IWorldPersistChunkMessage {
  type: "persistChunk";
  chunk: { chunk_x: number; chunk_y: number; chunk_size: number };
  terrains: readonly TerrainDefinition[];
}

/** Sent in response to a "shutdown" once the loop has stopped scheduling ticks. */
export interface IWorldStoppedMessage {
  type: "stopped";
}

export type TWorkerToMainMessage =
  | TWorldBroadcastMessage
  | IWorldPersistChunkMessage
  | IWorldStoppedMessage;
