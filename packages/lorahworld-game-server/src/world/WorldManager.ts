// WorldManager.ts
//
// Owns the set of live worlds on the main thread. Worlds are spawned lazily on
// the first join and torn down once empty (see WorldHandle). The manager routes
// each socket's inputs to the worker for the world it joined, keyed by a
// socket -> { world_id, uid } association.
//
// The class is the composition point; its flows and bookkeeping live in
// world-manager/: joining (join-world.ts), leaving and closing worlds
// (world-exits.ts), world swaps (world-swap.ts, PendingWorldSwaps.ts), the
// live worlds (WorldHandles.ts), who plays where (connected-players.ts), the
// modes that follow a player between worlds (PlayerModes.ts) and the inputs
// stamped with the socket's uid (stamped-world-input.ts).

import type { IGameServerSocket } from "@/transport/GameServerTransport";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobSpawningSetting,
  PvpSetting,
} from "@lorahworld/common/WorldDefinition";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type {
  AnnounceWorldDeletedEvent,
  CastSpellRequest,
  MeleeAttackRequest,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { TAdminPlayerCommandResult } from "@lorahworld/common/GameState";
import {
  atmosphereSupportsWeather,
  getAtmosphereTypeDefinition,
  type WeatherCondition,
} from "@lorahworld/common/Atmosphere";
import type { GameModeId } from "@lorahworld/common/GameModes";
import type { ISocketAssociation } from "@/SocketUserMap";
import type WorldHandle from "./WorldHandle";
import type { TAdminPlayerCommandSpec } from "./WorldHandle";
import type { TWorldInputMessage } from "./world-messages";
import type { IWorldManagerOpts } from "./world-manager/IWorldManagerOpts";
import {
  connectedSocket,
  createWorldManagerState,
  type IWorldManagerState,
} from "./world-manager/WorldManagerState";
import { joinWorld } from "./world-manager/join-world";
import {
  closeWorld,
  leaveWorld,
  shutdownWorlds,
  type IWorldManagerShutdownSummary,
} from "./world-manager/world-exits";
import { initiateWorldSwap, type IInitiateWorldSwapOpts } from "./world-manager/world-swap";
import * as players from "./world-manager/connected-players";
import {
  stampedWorldInput,
  type TStampedWorldInputKind,
  type TStampedWorldInputRequest,
} from "./world-manager/stamped-world-input";

export type { IWorldManagerOpts } from "./world-manager/IWorldManagerOpts";
export { DEFAULT_WORLD_IDLE_SHUTDOWN_MS } from "./world-manager/WorldHandles";
export { PENDING_WORLD_SWAP_TTL_MS } from "./world-manager/PendingWorldSwaps";
export { SERVER_SHUTTING_DOWN_JOIN_REJECTION } from "./world-manager/join-world";
export type { IWorldManagerShutdownSummary } from "./world-manager/world-exits";
export type { IInitiateWorldSwapOpts, IPortalWorldSwapRequest } from "./world-manager/world-swap";
export type {
  IConnectedPlayer,
  IJoinedCharacterReference,
} from "./world-manager/connected-players";
export type {
  TStampedWorldInputKind,
  TStampedWorldInputRequest,
} from "./world-manager/stamped-world-input";

export class WorldManager {
  private readonly state: IWorldManagerState;

  public constructor(opts: IWorldManagerOpts) {
    this.state = createWorldManagerState(opts);
  }

  // --- Joining and leaving ---------------------------------------------

  /** A validated playerJoin (see join-world.ts: the character, then where it lands). */
  public join(socket: IGameServerSocket, req: JoinGameRequest): Promise<void> {
    return joinWorld(this.state, socket, req);
  }

  /** Handle a playerLeave or disconnect for a socket. */
  public leave(socket: IGameServerSocket): void {
    leaveWorld(this.state, socket);
  }

  /** Move a player to another world through a leave and rejoin (see world-swap.ts). */
  public initiateWorldSwap(opts: IInitiateWorldSwapOpts): boolean {
    return initiateWorldSwap(this.state, opts);
  }

  // --- Inputs into the socket's world ----------------------------------
  // Each request's uid is stamped from the socket's association (made by
  // the validated playerJoin), so a client can never act as someone else.

  private sendToSocketWorld(
    socketId: string,
    message: (association: ISocketAssociation) => TWorldInputMessage,
  ): void {
    const association = this.state.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.state.worlds.get(association.world_id)?.sendInput(message(association));
  }

  /** Movement, stamped with when the main thread took it off the socket. */
  public move(socketId: string, input: ClientControlsInput): void {
    this.sendToSocketWorld(socketId, () => ({
      type: "input",
      kind: "move",
      input,
      received_at: Date.now(),
    }));
  }

  /** A gameplay input carried as `request` (see stamped-world-input.ts). */
  public forwardInput<K extends TStampedWorldInputKind>(
    socketId: string,
    kind: K,
    request: TStampedWorldInputRequest<K>,
  ): void {
    this.sendToSocketWorld(socketId, ({ uid }) => stampedWorldInput(kind, request, uid));
  }

  public meleeAttack(socketId: string, attack: MeleeAttackRequest): void {
    this.sendToSocketWorld(socketId, ({ uid }) => ({
      type: "input",
      kind: "meleeAttack",
      attack: { ...attack, uid },
    }));
  }

  public castSpell(socketId: string, cast: CastSpellRequest): void {
    this.sendToSocketWorld(socketId, ({ uid }) => ({
      type: "input",
      kind: "castSpell",
      cast: { ...cast, uid },
    }));
  }

  /**
   * A terrain query, answered to the player's room and bounded around their
   * position; is_admin comes from the socket layer (only the main thread
   * can reach the admin store).
   */
  public queryTerrain(socketId: string, query: QueryTerrainRequest, is_admin: boolean = false): void {
    this.sendToSocketWorld(socketId, ({ uid }) => ({
      type: "input",
      kind: "queryTerrain",
      query: { ...query, uid, is_admin },
    }));
  }

  // --- Who plays where (see connected-players.ts) ----------------------

  /** Character the socket joined its world with; null while it sits in the lobby. */
  public getSocketCharacter(socketId: string): players.IJoinedCharacterReference | null {
    return players.joinedCharacterOf(this.state.sockets.getAssociation(socketId));
  }

  /** World a socket has joined; null while it sits in the lobby. */
  public getSocketWorldId(socketId: string): string | null {
    return this.state.sockets.getAssociation(socketId)?.world_id ?? null;
  }

  /** The player a socket plays as ("me" for an admin's per-player command). */
  public getSocketPlayer(socketId: string): players.IConnectedPlayer | null {
    return players.connectedPlayerOf(this.state.sockets.getAssociation(socketId));
  }

  /** A playing player in any world, by uid or character name (any case). */
  public findConnectedPlayer(target: string): players.IConnectedPlayer | null {
    return players.findConnectedPlayer(this.state.sockets.entries(), target);
  }

  /** The player `uid` as they are playing; null while they play in no world. */
  public getConnectedPlayer(uid: string): players.IConnectedPlayer | null {
    return players.getConnectedPlayer(this.state.sockets.entries(), uid);
  }

  /**
   * Tell every world `uid` plays in which party they are in now (null:
   * none). A world they join later hears it with the join.
   */
  public setPlayerParty(uid: string, party_id: string | null): void {
    for (const worldId of players.worldsPlayedIn(this.state.sockets.entries(), uid)) {
      this.state.worlds.get(worldId)?.setPlayerParty(uid, party_id);
    }
  }

  /** The tutorial world's id, when the server runs a tutorial. */
  public get tutorialWorldId(): string | null {
    return this.state.opts.tutorial?.world_id ?? null;
  }

  // --- Modes that follow a player (see PlayerModes.ts) -----------------

  public isPlayerInGodMode(uid: string): boolean {
    return this.state.modes.isInGodMode(uid);
  }

  public setPlayerGodMode(uid: string, enabled: boolean): void {
    this.state.modes.setGodMode(uid, enabled);
  }

  public getPlayerGameMode(uid: string): GameModeId {
    return this.state.modes.gameModeOf(uid);
  }

  public setPlayerGameMode(uid: string, game_mode: GameModeId): void {
    this.state.modes.setGameMode(uid, game_mode);
    // Whether the player list may say where they are follows the mode
    this.state.opts.onPlayersChanged?.();
  }

  /**
   * Run an admin per-player command in the named world (see
   * WorldHandle.runAdminPlayerCommand); a world that is not running answers
   * `world_unavailable` — there is nobody in it to act on anyway.
   */
  public runAdminPlayerCommand(
    worldId: string,
    spec: TAdminPlayerCommandSpec,
  ): Promise<TAdminPlayerCommandResult> {
    const handle: WorldHandle | undefined = this.state.worlds.get(worldId);
    if (!handle) {
      return Promise.resolve({
        request_id: crypto.randomUUID(),
        ok: false,
        code: "world_unavailable",
      });
    }
    return handle.runAdminPlayerCommand(spec);
  }

  // --- The worlds ------------------------------------------------------

  public getWorld(worldId: string): WorldHandle | undefined {
    return this.state.worlds.get(worldId);
  }

  /** Ids of worlds with a live (spawning or running) worker. */
  public get activeWorldIds(): readonly string[] {
    return this.state.worlds.ids;
  }

  /** Ids of worlds whose worker is running and has loaded its row. */
  public listLoadedWorldIds(): readonly string[] {
    return this.state.worlds.loadedIds();
  }

  /** Writes queued for Postgres and not yet settled, across every world. */
  public get pendingWrites(): number {
    return this.state.worlds.pendingWrites;
  }

  /** Empty a world being deleted and stop it (see world-exits.ts); the kicked socket ids. */
  public closeWorld(worldId: string): Promise<readonly string[]> {
    return closeWorld(this.state, worldId);
  }

  /** Allow joins into a world id again once its deletion has completed. */
  public releaseWorld(worldId: string): void {
    this.state.worlds.release(worldId);
  }

  /** Whether a world is mid-deletion, so nothing may join or re-create it yet. */
  public isClosingWorld(worldId: string): boolean {
    return this.state.worlds.isClosing(worldId);
  }

  /**
   * Tell sockets kicked by a world deletion where they go next — once the
   * deletion has completed, so a client that rejoins at once is never
   * refused by its guard. Sockets that disconnected meanwhile are skipped.
   */
  public notifyWorldDeleted(socketIds: readonly string[], event: AnnounceWorldDeletedEvent): void {
    for (const socketId of socketIds) {
      connectedSocket(this.state, socketId)?.emit("worldDeleted", event);
    }
  }

  /**
   * Ask every running world to save the players whose state changed since
   * it last saved them (see player-autosave-timer.ts); how many were asked.
   */
  public autosaveNow(): number {
    if (this.state.shuttingDown) {
      return 0;
    }
    return this.state.worlds.all().filter((handle) => handle.requestAutosave()).length;
  }

  /** Whether {@link shutdown} has begun. */
  public get isShuttingDown(): boolean {
    return this.state.shuttingDown;
  }

  /** Stop every world for the server going down (see world-exits.ts). */
  public shutdown(): Promise<IWorldManagerShutdownSummary> {
    return shutdownWorlds(this.state);
  }

  // --- An admin's world settings ---------------------------------------
  // Each pushes the new value into the world's running worker and returns
  // true, or returns false when the world has none — the caller has already
  // persisted it, so the world starts with it the next time it is loaded.

  public setWorldTimeEpoch(worldId: string, world_time_epoch_ms: number): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.setWorldTimeEpoch(world_time_epoch_ms));
  }

  public setWorldMobSpawning(worldId: string, mob_spawning: MobSpawningSetting): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.setMobSpawning(mob_spawning));
  }

  public setWorldInventoryOnDeath(worldId: string, rule: InventoryOnDeathSetting): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.setInventoryOnDeath(rule));
  }

  public setWorldBuilding(worldId: string, building: BuildingSetting): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.setBuilding(building));
  }

  public setWorldPvp(worldId: string, pvp: PvpSetting): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.setPvp(pvp));
  }

  /** Disabling them closes the world's open rifts. */
  public setWorldDungeonPortals(worldId: string, dungeon_portals: DungeonPortalsSetting): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.setDungeonPortals(dungeon_portals));
  }

  /** Close the rift to a dungeon world in the world it stands in, if that world runs. */
  public closeDungeonPortal(worldId: string, dungeon_world_id: string): boolean {
    return this.state.worlds.withRunning(worldId, (h) => h.closeDungeonPortal(dungeon_world_id));
  }

  /**
   * Switch a world's weather (an admin's `setWeather`), if it has a running
   * worker and its atmosphere can have the condition. Weather is live state:
   * a world not loaded starts in its atmosphere's initial weather.
   */
  public setWorldWeather(
    worldId: string,
    weather: WeatherCondition,
  ): "applied" | "unsupported" | "not_loaded" {
    const handle: WorldHandle | undefined = this.state.worlds.get(worldId);
    if (!handle?.isActive || handle.atmosphere === null) {
      return "not_loaded";
    }
    if (!atmosphereSupportsWeather(getAtmosphereTypeDefinition(handle.atmosphere), weather)) {
      return "unsupported";
    }
    handle.setWeather(weather);
    return "applied";
  }
}

export default WorldManager;
