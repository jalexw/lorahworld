// world-runtime.ts
//
// The side-effectful dependencies a WorldHandle needs to run a world: starting
// the worker that runs its game loop, loading the world's stored settings and
// terrain, and persisting what it generates. Bundling them behind an interface
// keeps WorldHandle / WorldManager independent of where a world runs and is
// stored: the dedicated server wires a Bun worker thread and Postgres
// (apps/lorahworld-server/src/world/world-runtime.ts), a game played offline
// an in-process world and memory (local/in-process-world-runtime.ts), tests
// inject fakes.

import type { IWorldTerrainData } from "@lorahworld/common/TerrainMap";
import type { TBinaryData } from "@lorahworld/common/Terrain";
import type WorldPersistenceQueue from "@/terrain/WorldPersistenceQueue";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type { IWorldBlockData } from "@lorahworld/common/Blocks";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldMovementFriction,
} from "@lorahworld/common/WorldDefinition";
import type { AtmosphereTypeId } from "@lorahworld/common/Atmosphere";
import type {
  TMainToWorkerMessage,
  TWorkerToMainMessage,
} from "./world-messages";

/** The minimal worker surface WorldHandle depends on (real Worker or a fake). */
export interface IWorldWorker {
  postMessage(message: TMainToWorkerMessage): void;
  terminate(): void;
  addEventListener(
    type: "message",
    listener: (event: { data: TWorkerToMainMessage }) => void,
  ): void;
}

export interface ILoadedWorldTerrain {
  terrain: IWorldTerrainData;
  // The world's persisted voxel blocks (generated trees + player builds).
  blocks: IWorldBlockData;
  // The terrain generator the world is stored with (DB row is authoritative).
  terrain_generator: string;
  // Unix timestamp (ms) the world's clock runs from: the world's own time
  // epoch, or the epoch derived from the last admin `setTime` override.
  time_epoch_ms: number;
  // The world's mob spawning setting (DB row is authoritative; 'peaceful'
  // worlds only spawn the passive animals, 'no-mobs' worlds nothing).
  mob_spawning: MobSpawningSetting;
  // The world's mob despawning setting (DB row is authoritative; 'never'
  // worlds keep mobs until killed).
  mob_despawning: MobDespawningSetting;
  // The world's ground / air movement friction (DB row is authoritative).
  movement_friction: WorldMovementFriction;
  // The world's atmosphere type (DB row is authoritative): sky, fog, light
  // and which weather the world can have.
  atmosphere: AtmosphereTypeId;
  // What a killed player's inventory does (DB row is authoritative).
  inventory_on_death: InventoryOnDeathSetting;
  // Whether rifts to dungeons open in the world (DB row is authoritative).
  dungeon_portals: DungeonPortalsSetting;
  // Whether players may change the world's blocks (DB row is authoritative).
  building: BuildingSetting;
  // Whether players may hurt each other in the world (DB row is authoritative).
  pvp: PvpSetting;
  // What makes the world a dungeon (its world_dungeons row), or null.
  dungeon: WorldDungeon | null;
}

export interface IWorldRuntime {
  createWorker(): IWorldWorker;
  loadTerrain(worldId: string): Promise<ILoadedWorldTerrain>;
  /**
   * The world's single background write queue (generated chunks, player
   * block edits AND departing players' state) — one queue so writes apply
   * in game-loop order and a block edit can never race the insert of the
   * chunk it edits.
   */
  createPersistenceQueue(worldId: string): WorldPersistenceQueue;
  /**
   * Wraps each binary section of a packed payload right before it is
   * emitted, for transports that only send some kinds of typed array as
   * binary (the dedicated server's Socket.IO engine wants Node Buffers).
   * Unset: the sections go out as they are.
   */
  socketBinary?: (data: TBinaryData) => TBinaryData;
  /**
   * False when the persistence queue keeps neither generated chunks nor
   * block edits (a game played offline): the worlds are then told not to
   * report them at all. Unset: they are persisted.
   */
  persistsWorldEdits?: boolean;
}
