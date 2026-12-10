// WorldHandle.ts
//
// Wraps a single world's worker thread and its lifecycle. Spawns the worker
// lazily, buffers inputs until it is ready, relays the worker's broadcast
// events to the world's Socket.IO room, persists the chunks it generates, and
// tears the worker down once the world has been empty for the idle grace
// period.

import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type WorldPersistenceQueue from "@/terrain/WorldPersistenceQueue";
import PendingPlayerStateSaves from "./PendingPlayerStateSaves";
import { playerRoomName } from "./room-names";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { IWorldRuntime, IWorldWorker } from "./world-runtime";
import type {
  TMainToWorkerMessage,
  TWorkerToMainMessage,
  TWorldBroadcastMessage,
} from "./world-messages";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { DungeonTypeId, WorldDungeon } from "@lorahworld/common/Dungeons";
import { measurePerfSpan, type WorldPerfReport } from "@lorahworld/common/Perf";
import type { IPerfReportingConfig } from "@/utils/perf-config";
import type {
  AtmosphereTypeId,
  WeatherCondition,
} from "@lorahworld/common/Atmosphere";
import { packedMapEditedEventForSocket, packedTerrainPayloadForSocket } from "./socket-binary";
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
  IPortalContact,
  TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";

// How long to wait for a worker's graceful "stopped" ack before terminating it.
const GRACEFUL_STOP_TIMEOUT_MS = 2_000 as const satisfies number;

/**
 * How long an admin per-player command waits for the world's answer before
 * giving up. Generous: a command sent while the world is still spawning
 * (loading terrain) is buffered until the loop starts and answered on its
 * first tick.
 */
export const ADMIN_PLAYER_COMMAND_TIMEOUT_MS = 10_000 as const satisfies number;

/**
 * How long a departed player's next join waits for this world to report
 * (and the queue to write) the state they carried out. Normally a tick plus
 * one database write; the cap only matters if the world never reports them.
 */
export const PLAYER_STATE_SAVE_TIMEOUT_MS = 5_000 as const satisfies number;

/** An admin per-player command as callers issue it — the handle mints the request_id. */
export type TAdminPlayerCommandSpec =
  | Omit<IHealPlayerCommand, "request_id">
  | Omit<IGiveItemCommand, "request_id">
  | Omit<IGrantSkillExperienceCommand, "request_id">
  | Omit<IGrantLoadoutCommand, "request_id">
  | Omit<ISetGodModeCommand, "request_id">
  | Omit<ISetGameModeCommand, "request_id">
  | Omit<IOpenDungeonPortalCommand, "request_id">
  | Omit<IPlacePrefabCommand, "request_id">
  | Omit<IEditTerrainCommand, "request_id">;

interface IPendingAdminPlayerCommand {
  resolve: (result: TAdminPlayerCommandResult) => void;
  timer: ReturnType<typeof setTimeout>;
}

type TWorldHandleState = "spawning" | "ready" | "terminating" | "terminated";

export interface IWorldHandleOpts {
  worldId: string;
  server: IGameServer;
  roomName: string;
  runtime: IWorldRuntime;
  config: LorahworldServerConfig;
  logger: ILogger;
  // Grace period after the last player leaves before the worker is torn down.
  idleShutdownMs: number;
  // Invoked when this handle begins terminating so the manager can drop it.
  onTerminated: () => void;
  // Players in this world standing inside a portal block (throttled by the
  // worker); the manager moves them to the portal's destination world.
  onPortalContacts?: (contacts: readonly IPortalContact[]) => void;
  // Rifts to dungeons that opened or closed in this world (including every
  // rift still open when it stops), for the dungeon bookkeeping.
  onDungeonPortals?: (
    opened: readonly { dungeon_world_id: WorldId; dungeon_type_id: DungeonTypeId }[],
    closed: readonly WorldId[],
  ) => void;
  // Invoked once the worker is gone and every queued write has settled
  // (after onTerminated), with what the world was: e.g. so a cleared
  // dungeon nobody is in any more can be deleted.
  onClosed?: (summary: IWorldHandleClosedSummary) => void;
  // How the worker's game loop profiler reports (unset = the defaults).
  perf?: IPerfReportingConfig;
  // The worker's game loop performance over each report window.
  onPerfReport?: (report: WorldPerfReport) => void;
}

/** What a world that just finished closing was, for whoever tidies up after it. */
export interface IWorldHandleClosedSummary {
  worldId: WorldId;
  /** Its dungeon record as it loaded, or null for an ordinary world (or one that never loaded). */
  dungeon: WorldDungeon | null;
  /** Whether its dungeon was cleared by the time it closed. */
  dungeonCleared: boolean;
}

export class WorldHandle {
  private readonly opts: IWorldHandleOpts;
  private readonly persistence: WorldPersistenceQueue;
  private worker: IWorldWorker | null = null;
  private state: TWorldHandleState = "spawning";
  // Inputs that arrive while the worker is still spawning (terrain loading).
  private readonly inputBuffer: TMainToWorkerMessage[] = [];
  private players: number = 0;
  // The atmosphere type the world loaded with (worlds row), once known, so
  // the main thread can answer "can this world have that weather?" without
  // asking the worker.
  private loadedAtmosphere: AtmosphereTypeId | null = null;
  // The world's dungeon record as it loaded (null for ordinary worlds), and
  // whether that dungeon has been cleared since (from its progress reports).
  private loadedDungeon: WorldDungeon | null = null;
  private dungeonCleared: boolean = false;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  // Resolved once the worker is torn down AND the persistence queue has
  // flushed, so close() callers know no more writes for this world are in
  // flight.
  private resolveClosed!: () => void;
  private readonly closedPromise: Promise<void>;
  // Admin per-player commands sent to the worker and not yet answered, by
  // request_id; settled by the worker's adminPlayerCommandResults message,
  // by timeout, or (as unavailable) when the worker goes away.
  private readonly pendingAdminPlayerCommands: Map<
    string,
    IPendingAdminPlayerCommand
  > = new Map();
  // Departed players whose carried-out state this world has yet to report
  // (and the queue to write); their next join waits on it.
  private readonly pendingPlayerStateSaves: PendingPlayerStateSaves;

  public constructor(opts: IWorldHandleOpts) {
    this.opts = opts;
    this.persistence = opts.runtime.createPersistenceQueue(opts.worldId);
    this.pendingPlayerStateSaves = new PendingPlayerStateSaves({
      timeoutMs: PLAYER_STATE_SAVE_TIMEOUT_MS,
      onTimeout: (uid: string): void => {
        this.opts.logger.warn(
          `World '${this.opts.worldId}' did not report the state of departed player '${uid}' within ${PLAYER_STATE_SAVE_TIMEOUT_MS}ms; their next join loads what was last saved.`,
        );
      },
    });
    this.closedPromise = new Promise<void>((resolve): void => {
      this.resolveClosed = resolve;
    });
  }

  public get worldId(): string {
    return this.opts.worldId;
  }

  public get playerCount(): number {
    return this.players;
  }

  /** Terrain / block / player writes queued for Postgres and not yet settled. */
  public get pendingWrites(): number {
    return this.persistence.pendingWrites;
  }

  /** True while the worker is spawning or running (i.e. usable for new joins). */
  public get isActive(): boolean {
    return this.state === "spawning" || this.state === "ready";
  }

  /** The world's dungeon record as it loaded, or null (ordinary world, or not loaded yet). */
  public get dungeon(): WorldDungeon | null {
    return this.loadedDungeon;
  }

  /** The world's atmosphere type, or null until its row has been loaded. */
  public get atmosphere(): AtmosphereTypeId | null {
    return this.loadedAtmosphere;
  }

  /** Create the worker, load terrain, and start the loop. */
  public async spawn(): Promise<void> {
    const worker: IWorldWorker = this.opts.runtime.createWorker();
    this.worker = worker;
    worker.addEventListener("message", (event: { data: TWorkerToMainMessage }): void => {
      this.onWorkerMessage(event.data);
    });

    let loaded;
    try {
      loaded = await this.opts.runtime.loadTerrain(this.opts.worldId);
    } catch (e: unknown) {
      const message: string = e instanceof Error ? e.message : String(e);
      this.opts.logger.error(
        `Failed to load terrain for world '${this.opts.worldId}': ${message}`,
      );
      this.finishTeardown();
      return;
    }

    // A teardown may have been requested while terrain was loading.
    if (this.state !== "spawning") {
      return;
    }

    const config: LorahworldServerConfig = this.opts.config;
    const world_id: WorldId = this.opts.worldId;
    worker.postMessage({
      type: "init",
      world_id,
      config,
      terrain: loaded.terrain,
      blocks: loaded.blocks,
      terrain_generator: loaded.terrain_generator,
      world_time_epoch_ms: loaded.time_epoch_ms,
      mob_spawning: loaded.mob_spawning,
      mob_despawning: loaded.mob_despawning,
      movement_friction: loaded.movement_friction,
      atmosphere: loaded.atmosphere,
      inventory_on_death: loaded.inventory_on_death,
      dungeon_portals: loaded.dungeon_portals,
      building: loaded.building,
      pvp: loaded.pvp,
      dungeon: loaded.dungeon,
      perf: this.opts.perf,
      persist_world_edits: this.opts.runtime.persistsWorldEdits,
    });
    this.loadedAtmosphere = loaded.atmosphere;
    this.loadedDungeon = loaded.dungeon;
    this.dungeonCleared = loaded.dungeon?.cleared ?? false;
    this.state = "ready";

    // Flush inputs that arrived during spawn, preserving order.
    for (const buffered of this.inputBuffer) {
      worker.postMessage(buffered);
    }
    this.inputBuffer.length = 0;
  }

  /** Forward a client input to the worker (buffered while still spawning). */
  public sendInput(message: TMainToWorkerMessage): void {
    if (this.state === "ready" && this.worker) {
      this.worker.postMessage(message);
    } else if (this.state === "spawning") {
      this.inputBuffer.push(message);
    }
    // If terminating/terminated, drop: a new join will create a fresh handle.
  }

  /**
   * Rebase this world's clock (an admin's `setTime`). Buffered like any other
   * message if the worker is still spawning, so it lands right after the init
   * that carried the world's previous epoch.
   */
  public setWorldTimeEpoch(world_time_epoch_ms: number): void {
    this.sendInput({ type: "setWorldTimeEpoch", world_time_epoch_ms });
  }

  /**
   * Switch this world's weather (an admin's `setWeather`). Buffered like any
   * other message while the worker is still spawning.
   */
  public setWeather(weather: WeatherCondition): void {
    this.sendInput({ type: "setWeather", weather });
  }

  /**
   * Switch this world's mob spawning setting (an admin's `setMobSpawning`;
   * the row has already been written). Buffered like any other message
   * while the worker is still spawning, so it lands right after the init
   * that carried the world's previous setting.
   */
  public setMobSpawning(mob_spawning: MobSpawningSetting): void {
    this.sendInput({ type: "setMobSpawning", mob_spawning });
  }

  /**
   * Switch what a killed player's inventory does in this world (an admin's
   * `setInventoryOnDeath`; the row has already been written). Buffered like
   * any other message while the worker is still spawning.
   */
  public setInventoryOnDeath(inventory_on_death: InventoryOnDeathSetting): void {
    this.sendInput({ type: "setInventoryOnDeath", inventory_on_death });
  }

  /**
   * Switch whether players may change this world's blocks (an admin's
   * `setBuilding`; the row has already been written). Buffered like any
   * other message while the worker is still spawning.
   */
  public setBuilding(building: BuildingSetting): void {
    this.sendInput({ type: "setBuilding", building });
  }

  /**
   * Switch whether players may hurt each other in this world (an admin's
   * `setPvp`; the row has already been written). Buffered like any other
   * message while the worker is still spawning.
   */
  public setPvp(pvp: PvpSetting): void {
    this.sendInput({ type: "setPvp", pvp });
  }

  /**
   * Switch whether rifts to dungeons open in this world (an admin's
   * `setDungeonPortals`; the row has already been written). Buffered like
   * any other message while the worker is still spawning.
   */
  public setDungeonPortals(dungeon_portals: DungeonPortalsSetting): void {
    this.sendInput({ type: "setDungeonPortals", dungeon_portals });
  }

  /**
   * Ask the running world to save every player whose state changed since it
   * last saved them (see player-state-autosave.ts). Returns false when there
   * is no running world to ask: one still spawning has nobody in it yet,
   * and one going away saves everyone as it stops.
   */
  public requestAutosave(): boolean {
    if (this.state !== "ready" || !this.worker) {
      return false;
    }
    this.worker.postMessage({ type: "autosave" });
    return true;
  }

  /** Close the rift in this world leading to a dungeon that is gone, if any. */
  public closeDungeonPortal(dungeon_world_id: WorldId): void {
    this.sendInput({ type: "closeDungeonPortal", dungeon_world_id });
  }

  /**
   * Put a player in a party, or out of one (`party_id` null): the main
   * thread keeps the parties and tells each world of its players' (see
   * parties/PartyController.ts). Buffered like any other input until the
   * worker is ready.
   */
  public setPlayerParty(uid: string, party_id: string | null): void {
    this.sendInput({ type: "setPlayerParty", uid, party_id });
  }

  /**
   * Run an admin per-player command (heal, give item) in this world and
   * resolve with the game loop's answer. Never rejects: a world that is
   * going away answers `world_unavailable`, one that never answers
   * `timed_out`, so the socket handler always has something to acknowledge
   * with.
   */
  public runAdminPlayerCommand(
    spec: TAdminPlayerCommandSpec,
  ): Promise<TAdminPlayerCommandResult> {
    const request_id: string = crypto.randomUUID();
    if (!this.isActive) {
      return Promise.resolve({
        request_id,
        ok: false,
        code: "world_unavailable",
      });
    }
    return new Promise<TAdminPlayerCommandResult>((resolve): void => {
      const timer = setTimeout((): void => {
        if (this.pendingAdminPlayerCommands.delete(request_id)) {
          this.opts.logger.warn(
            `World '${this.opts.worldId}' did not answer admin command '${spec.type}' (${request_id}) within ${ADMIN_PLAYER_COMMAND_TIMEOUT_MS}ms.`,
          );
          resolve({ request_id, ok: false, code: "timed_out" });
        }
      }, ADMIN_PLAYER_COMMAND_TIMEOUT_MS);
      this.pendingAdminPlayerCommands.set(request_id, { resolve, timer });
      this.sendInput({
        type: "input",
        kind: "adminPlayerCommand",
        command: { ...spec, request_id },
      });
    });
  }

  private settleAdminPlayerCommand(result: TAdminPlayerCommandResult): void {
    const pending = this.pendingAdminPlayerCommands.get(result.request_id);
    if (!pending) {
      // Already timed out, or an answer to nobody: nothing to do
      return;
    }
    this.pendingAdminPlayerCommands.delete(result.request_id);
    clearTimeout(pending.timer);
    pending.resolve(result);
  }

  /**
   * Force this world down now (an admin deleting it), regardless of how many
   * players are still counted in it. Resolves once the worker is gone and
   * every queued terrain/block write has settled, so the caller can safely
   * delete the world's database rows without a late flush re-creating them.
   */
  public close(): Promise<void> {
    this.beginTeardown();
    return this.closedPromise;
  }

  /**
   * Resolves once the state a departing player carried out of this world
   * has been written (or the wait gave up), so their next join loads it
   * rather than the row from before. Call right after sending their leave.
   */
  public awaitPlayerStateSaved(uid: string): Promise<void> {
    if (this.state === "terminated") {
      return Promise.resolve();
    }
    return this.pendingPlayerStateSaves.expect(uid);
  }

  /** A player joined this world. Cancels any pending idle teardown. */
  public addPlayer(): void {
    this.players++;
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  /** A player left this world. Schedules teardown when the world empties. */
  public removePlayer(): void {
    this.players = Math.max(0, this.players - 1);
    if (this.players === 0 && this.isActive) {
      this.scheduleTeardown();
    }
  }

  private scheduleTeardown(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    // A runtime that persists no terrain or block edits (a game played
    // offline) holds a world's builds in the running world alone, so the
    // world is kept running while empty rather than lost. Dungeons hold
    // nothing of the kind (nobody builds in them, and their progress is
    // stored), so they are torn down like any other world.
    if (
      this.opts.runtime.persistsWorldEdits === false &&
      this.state === "ready" &&
      !this.loadedDungeon
    ) {
      return;
    }
    if (this.opts.idleShutdownMs <= 0) {
      this.beginTeardown();
      return;
    }
    this.idleTimer = setTimeout((): void => {
      this.idleTimer = null;
      this.beginTeardown();
    }, this.opts.idleShutdownMs);
  }

  private beginTeardown(): void {
    if (this.state === "terminating" || this.state === "terminated") {
      return;
    }
    const wasReady: boolean = this.state === "ready";
    this.state = "terminating";
    // Drop ourselves from the manager immediately so any new join spins up a
    // fresh worker rather than reusing this one.
    this.opts.onTerminated();

    if (wasReady && this.worker) {
      // Ask the loop to stop and flush; fall back to a hard terminate if the
      // worker never acknowledges.
      this.stopTimer = setTimeout((): void => {
        this.opts.logger.warn(
          `World '${this.opts.worldId}' worker did not acknowledge shutdown in time; terminating.`,
        );
        this.finishTeardown();
      }, GRACEFUL_STOP_TIMEOUT_MS);
      this.worker.postMessage({ type: "shutdown" });
    } else {
      // Still spawning (no init sent yet) or no worker: terminate directly.
      this.finishTeardown();
    }
  }

  private finishTeardown(): void {
    if (this.state === "terminated") {
      return;
    }
    this.state = "terminated";
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    // Nobody is left to answer the commands still in flight
    for (const [request_id] of [...this.pendingAdminPlayerCommands]) {
      this.settleAdminPlayerCommand({
        request_id,
        ok: false,
        code: "world_unavailable",
      });
    }
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch (e: unknown) {
        const message: string = e instanceof Error ? e.message : String(e);
        this.opts.logger.warn(
          `Error terminating worker for world '${this.opts.worldId}': ${message}`,
        );
      }
      this.worker = null;
    }
    // Flush any terrain/block/player writes still queued; failures are
    // logged by the queue. close() resolves only once the flush settles.
    void this.persistence.flush().then((): void => {
      this.resolveClosed();
      // Nobody is left to report the departed players not yet reported
      this.pendingPlayerStateSaves.settleAll();
      this.opts.onClosed?.({
        worldId: this.opts.worldId,
        dungeon: this.loadedDungeon,
        dungeonCleared: this.dungeonCleared,
      });
    });
    this.opts.logger.log(`World '${this.opts.worldId}' worker torn down.`);
  }

  private onWorkerMessage(message: TWorkerToMainMessage): void {
    switch (message.type) {
      case "broadcast":
        // Emitting encodes the payload and writes it to every socket in the
        // room, on the main thread every socket's events also wait on
        measurePerfSpan(`relay.${message.event}`, () => this.relayBroadcast(message));
        return;
      case "perfReport":
        this.opts.onPerfReport?.(message.report);
        return;
      case "persistChunk": {
        const chunk = new ChunkCoordinates({
          chunk_x: message.chunk.chunk_x,
          chunk_y: message.chunk.chunk_y,
          chunk_size: message.chunk.chunk_size,
        });
        this.persistence.enqueueChunk(chunk, message.terrains, message.blocks);
        return;
      }
      case "persistBlockEdits":
        this.persistence.enqueueBlockEdits(message.edits);
        return;
      case "persistPlayerStates":
        for (const snapshot of message.snapshots) {
          this.pendingPlayerStateSaves.settle(
            snapshot.uid,
            this.persistence.enqueuePlayerState(snapshot),
          );
        }
        return;
      case "autosavePlayerStates":
        // Queued like a departure's save, in game-loop order — but nobody's
        // rejoin waits on it: a departed player's own report (and write)
        // comes after it, and that is the one their next join must see
        for (const snapshot of message.snapshots) {
          void this.persistence.enqueuePlayerState(snapshot);
        }
        return;
      case "portalContacts":
        this.opts.onPortalContacts?.(message.contacts);
        return;
      case "adminPlayerCommandResults":
        for (const result of message.results) {
          this.settleAdminPlayerCommand(result);
        }
        return;
      case "persistDungeonProgress":
        this.dungeonCleared = message.progress.cleared;
        this.persistence.enqueueDungeonProgress(message.progress);
        return;
      case "dungeonPortals":
        this.opts.onDungeonPortals?.(message.opened, message.closed);
        return;
      case "stopped":
        this.finishTeardown();
        return;
    }
  }

  private relayBroadcast(message: TWorldBroadcastMessage): void {
    // A message stamped with a recipient goes to that player's room only
    // (e.g. terrain chunk payloads, which are heavy and per-player); one
    // stamped with several to theirs, encoded once for them all (a mob, to
    // the players in range of it); everything else goes to the whole world.
    const room = message.to_uid
      ? this.opts.server.to(playerRoomName(this.opts.worldId, message.to_uid))
      : message.to_uids
        ? this.opts.server.to(
            message.to_uids.map((uid: string): string => playerRoomName(this.opts.worldId, uid)),
          )
        : this.opts.server.to(this.opts.roomName);
    switch (message.event) {
      case "timeSync":
        room.emit("timeSync", message.payload);
        return;
      case "playerJoinedWorld":
        room.emit("playerJoinedWorld", message.payload);
        return;
      case "playerMoved":
        room.emit("playerMoved", message.payload);
        return;
      case "playerLeft":
        room.emit("playerLeft", message.payload);
        return;
      case "worldPlayerList":
        room.emit("worldPlayerList", message.payload);
        return;
      case "playerSpawned":
        room.emit("playerSpawned", message.payload);
        return;
      case "playerSpawnScheduled":
        room.emit("playerSpawnScheduled", message.payload);
        return;
      case "playerStateUpdated":
        room.emit("playerStateUpdated", message.payload);
        return;
      case "mobStateUpdated":
        room.emit("mobStateUpdated", message.payload);
        return;
      case "mobDespawned":
        room.emit("mobDespawned", message.payload);
        return;
      case "entitiesOutOfRange":
        room.emit("entitiesOutOfRange", message.payload);
        return;
      case "projectileSpawned":
        room.emit("projectileSpawned", message.payload);
        return;
      case "projectileRemoved":
        room.emit("projectileRemoved", message.payload);
        return;
      case "entityDamaged":
        room.emit("entityDamaged", message.payload);
        return;
      case "entityHealed":
        room.emit("entityHealed", message.payload);
        return;
      case "spellEffectPlayed":
        room.emit("spellEffectPlayed", message.payload);
        return;
      case "blockPlaced":
        room.emit("blockPlaced", message.payload);
        return;
      case "blockBroken":
        room.emit("blockBroken", message.payload);
        return;
      case "blockUpdated":
        room.emit("blockUpdated", message.payload);
        return;
      case "blockBreakingStarted":
        room.emit("blockBreakingStarted", message.payload);
        return;
      case "blockBreakingStopped":
        room.emit("blockBreakingStopped", message.payload);
        return;
      case "inventoryUpdated":
        room.emit("inventoryUpdated", message.payload);
        return;
      case "playerEquipmentUpdated":
        room.emit("playerEquipmentUpdated", message.payload);
        return;
      case "playerHeldItemUpdated":
        room.emit("playerHeldItemUpdated", message.payload);
        return;
      case "playerEmoted":
        room.emit("playerEmoted", message.payload);
        return;
      case "skillsUpdated":
        room.emit("skillsUpdated", message.payload);
        return;
      case "droppedItemUpdated":
        room.emit("droppedItemUpdated", message.payload);
        return;
      case "droppedItemRemoved":
        room.emit("droppedItemRemoved", message.payload);
        return;
      case "terrainLoaded":
        room.emit("terrainLoaded", packedTerrainPayloadForSocket(message.payload, this.opts.runtime.socketBinary));
        return;
      case "mapEdited":
        room.emit("mapEdited", packedMapEditedEventForSocket(message.payload, this.opts.runtime.socketBinary));
        return;
      case "serverMessage":
        room.emit("serverMessage", message.payload);
        return;
      case "dungeonStatus":
        room.emit("dungeonStatus", message.payload);
        return;
      case "tutorialStatus":
        room.emit("tutorialStatus", message.payload);
        return;
      case "npcsInWorld":
        room.emit("npcsInWorld", message.payload);
        return;
      case "npcDialog":
        room.emit("npcDialog", message.payload);
        return;
      case "spawnPointUpdated":
        room.emit("spawnPointUpdated", message.payload);
        return;
      case "questLog":
        room.emit("questLog", message.payload);
        return;
      case "fishingLineUpdated":
        room.emit("fishingLineUpdated", message.payload);
        return;
      default: {
        const _exhaustive: never = message;
        void _exhaustive;
      }
    }
  }
}

export default WorldHandle;
