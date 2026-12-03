// WorldManager.ts
//
// Owns the set of live worlds on the main thread. Worlds are spawned lazily on
// the first join and torn down once empty (see WorldHandle). The manager routes
// each socket's inputs to the worker for the world it joined, keyed by a
// socket -> { world_id, uid } association.

import type { IGameServerSocket } from "@/transport/GameServerTransport";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobSpawningSetting,
  PvpSetting,
} from "@lorahworld/common/WorldDefinition";
import type { WorldPerfReport } from "@lorahworld/common/Perf";
import type { IPerfReportingConfig } from "@/utils/perf-config";
import type { DungeonTypeId } from "@lorahworld/common/Dungeons";
import type { JoinGameRequest, WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type {
  StartBreakingBlockRequest,
  StopBreakingBlockRequest,
  TillSoilRequest,
  PlantSeedRequest,
  HarvestBlockRequest,
  ChestTransferRequest,
  CastSpellRequest,
  DropInventoryItemRequest,
  ConsumeInventoryItemRequest,
  CraftItemRequest,
  TalkToNpcRequest,
  ShearMobRequest,
  CastFishingLineRequest,
  ReelFishingLineRequest,
  SleepInBedRequest,
  DyeItemRequest,
  ChooseDialogOptionRequest,
  SuicideRequest,
  PlayEmoteRequest,
  MeleeAttackRequest,
  MoveInventoryItemRequest,
  EquipItemRequest,
  UnequipItemRequest,
  SelectHeldItemRequest,
  StartDrawingBowRequest,
  ReleaseBowRequest,
  SpendSkillPointRequest,
  ResetSkillTreeRequest,
  SetItemAbilityRequest,
  PlaceBlockRequest,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type {
  AnnounceWorldDeletedEvent,
  AnnounceWorldJoinedEvent,
  AnnounceWorldSwappedEvent,
} from "@lorahworld/common/SocketEvents";
import type {
  IPortalContact,
  IPortalContactDungeonEntrance,
  TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  Character,
  PersistedCharacterState,
  PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type { ICharacterStateStore } from "@/characters/ICharacterStateStore";
import SocketUserMap from "@/SocketUserMap";
import WorldHandle, {
  type IWorldHandleClosedSummary,
  type TAdminPlayerCommandSpec,
} from "./WorldHandle";
import { playerRoomName, worldRoomName } from "./room-names";
import type { IWorldRuntime } from "./world-runtime";
import {
  atmosphereSupportsWeather,
  getAtmosphereTypeDefinition,
  type WeatherCondition,
} from "@lorahworld/common/Atmosphere";
import {
  DEFAULT_GAME_MODE_ID,
  type GameModeId,
} from "@lorahworld/common/GameModes";
import type { CharacterTutorialStatus } from "@lorahworld/common/Tutorial";
import {
  resolveTutorialJoinRoute,
  type ITutorialJoinPolicy,
  type TTutorialJoinRoute,
} from "./tutorial-join-route";

export const DEFAULT_WORLD_IDLE_SHUTDOWN_MS = 15_000 as const satisfies number;

/**
 * How long a recorded swap destination waits for the player's rejoin before
 * expiring. Generous against a slow remount/reconnect; once expired, the
 * player's next join lands in the default world like any other.
 */
export const PENDING_WORLD_SWAP_TTL_MS = 60_000 as const satisfies number;

/** What a join is told while the server shuts down. */
export const SERVER_SHUTTING_DOWN_JOIN_REJECTION =
  "The server is shutting down. Try again once it is back." as const satisfies string;

/** What {@link WorldManager.shutdown} stopped. */
export interface IWorldManagerShutdownSummary {
  /** Worlds that were running (or spawning) and are now closed. */
  worlds: number;
  /** Players who were in a world, and whose state was saved as it stopped. */
  players: number;
}

/** A player's next join goes here instead of the default world. */
interface IPendingWorldSwap {
  world_id: string;
  /** Where in it they arrive, when the portal said (a dungeon's way out). */
  arrival_position?: [number, number, number];
  /** Set when the swap is the tutorial's rift out: arriving finishes it. */
  completes_tutorial?: true;
  expires_at_ms: number;
}

/** What a swap initiation needs to know (admin command and portal alike). */
export interface IInitiateWorldSwapOpts {
  uid: string;
  /** World the player is being moved out of (guards against stale requests). */
  from_world_id: string;
  to_world_id: string;
  /** Player-facing explanation carried on the worldSwapped event. */
  reason: string;
  /**
   * Where in the destination the player arrives (a dungeon's way out puts
   * them in front of the rift they went in by); absent for the
   * destination's own spawn rules.
   */
  arrival_position?: [number, number, number];
  /**
   * Set when the player is stepping through the tutorial's rift out: their
   * arrival finishes the tutorial (and starts them afresh).
   */
  completes_tutorial?: boolean;
}

/** A portal contact, resolved to the world it happened in. */
export interface IPortalWorldSwapRequest {
  uid: string;
  from_world_id: string;
  destination_world_id: string;
  /** Set for a rift to a dungeon: the dungeon world may not exist yet. */
  dungeon_entrance?: IPortalContactDungeonEntrance;
  /** Where in the destination the portal puts the player, if it says. */
  arrival_position?: [number, number, number];
}

/**
 * The character a socket is playing as, in the shape the wire events that
 * reference another player's character use. The appearance travels with the
 * identity so clients can draw the player (e.g. the lobby headshots) without a
 * second round trip.
 */
export interface IJoinedCharacterReference {
  character_id: string;
  character_name: string;
  character_appearance: PlayerAppearanceDefinition;
}

/**
 * A player currently playing in some world, as the admin per-player commands
 * (heal, give item) need to know them: who, where, and what to call them.
 */
export interface IConnectedPlayer {
  uid: string;
  world_id: string;
  character_name: string;
}

export interface IWorldManagerOpts {
  server: IGameServer;
  config: LorahworldServerConfig;
  // The single world every socket joins (there is currently no way to choose).
  defaultWorldId: string;
  /**
   * The tutorial world, and whether new characters are sent into it (see
   * tutorial-join-route.ts). Unset: there is no tutorial at all — every
   * join lands as if it did not exist.
   */
  tutorial?: ITutorialJoinPolicy;
  runtime: IWorldRuntime;
  // Resolves the character a join request names (and enforces ownership).
  characters: ICharacterStore;
  // What the character carried out of their last world (inventory, stats,
  // vitals, location), handed to the worker with the join.
  characterStates: ICharacterStateStore;
  logger: ILogger;
  // Grace period after the last player leaves before the worker is torn down.
  idleShutdownMs?: number;
  /**
   * Invoked when a world worker reports players standing inside a portal
   * block. The handler (see WorldSwapController) verifies the destination
   * world exists and then calls back into {@link WorldManager.initiateWorldSwap} —
   * the indirection exists because the existence check needs the database,
   * which the manager never touches.
   */
  onPortalContact?: (contact: IPortalWorldSwapRequest) => void;
  /**
   * Invoked when rifts to dungeons opened or closed in a world (every rift
   * still open closes with its world), so the dungeon bookkeeping knows
   * which dungeon worlds can still be reached.
   */
  onDungeonPortals?: (
    world_id: string,
    opened: readonly { dungeon_world_id: string; dungeon_type_id: DungeonTypeId }[],
    closed: readonly string[],
  ) => void;
  /**
   * Invoked once a world's worker is gone and its writes have settled (it
   * emptied out, or was closed), e.g. to delete a cleared dungeon.
   */
  onWorldClosed?: (summary: IWorldHandleClosedSummary) => void;
  /**
   * Invoked whenever who is playing where changes — a socket joins a world
   * or leaves one (a world deleted under it included), or a player's game
   * mode changes (an unseen player's world is not listed) — so the server's
   * player list can be sent out again.
   */
  onPlayersChanged?: () => void;
  /**
   * The party a player is in (see parties/PartyController.ts, which keeps
   * the parties across worlds), handed to each world they join; unset
   * means nobody is in a party.
   */
  getPlayerPartyId?: (uid: string) => string | null;
  /** How world workers' game loop profilers report (unset = the defaults). */
  perf?: IPerfReportingConfig;
  /** Each world worker's game loop performance over each report window. */
  onPerfReport?: (report: WorldPerfReport) => void;
}

export class WorldManager {
  private readonly opts: IWorldManagerOpts;
  private readonly worlds: Map<string, WorldHandle> = new Map();
  private readonly sockets: SocketUserMap = new SocketUserMap();
  private readonly idleShutdownMs: number;
  // Worlds an admin is currently deleting: joins into them are refused until
  // the deletion completes (releaseWorld), so a join racing the deletion can
  // never spin up a fresh worker over half-deleted database rows.
  private readonly closingWorlds: Set<string> = new Set();
  // uid => where that player's next join should land instead of the default
  // world. Written by initiateWorldSwap, consumed (once) by join. Keyed by
  // uid rather than socket id because the swap spans a leave-and-rejoin —
  // and may even span a reconnect on a fresh socket.
  private readonly pendingSwaps: Map<string, IPendingWorldSwap> = new Map();
  /**
   * Players in god mode (the admin `/god`): every world they join is told,
   * so it follows them through rifts and swaps until it is turned off or
   * the server restarts.
   */
  private readonly godModePlayers: Set<string> = new Set();
  /**
   * Players in a game mode other than survival (the admin `/gamemode`):
   * like god mode, every world they join is told, until it is switched
   * back or the server restarts.
   */
  private readonly playerGameModes: Map<string, GameModeId> = new Map();
  // uid => the save of the state that player carried out of the world they
  // just left; their next join waits on it so a quick rejoin (a world swap)
  // never loads the row from before the save.
  private readonly pendingPlayerStateSaves: Map<string, Promise<void>> =
    new Map();
  // Set by shutdown(): no world spawns and nobody joins from then on.
  private shuttingDown: boolean = false;

  public constructor(opts: IWorldManagerOpts) {
    this.opts = opts;
    this.idleShutdownMs = opts.idleShutdownMs ?? DEFAULT_WORLD_IDLE_SHUTDOWN_MS;
  }

  /** Writes queued for Postgres and not yet settled, across every world. */
  public get pendingWrites(): number {
    let total = 0;
    for (const handle of this.worlds.values()) {
      total += handle.pendingWrites;
    }
    return total;
  }

  private roomName(worldId: string): string {
    return worldRoomName(worldId);
  }

  private ensureWorld(worldId: string): WorldHandle {
    const existing = this.worlds.get(worldId);
    if (existing && existing.isActive) {
      return existing;
    }
    const handle = new WorldHandle({
      worldId,
      server: this.opts.server,
      roomName: this.roomName(worldId),
      runtime: this.opts.runtime,
      config: this.opts.config,
      logger: this.opts.logger,
      idleShutdownMs: this.idleShutdownMs,
      onPortalContacts: (contacts: readonly IPortalContact[]): void => {
        for (const contact of contacts) {
          this.opts.onPortalContact?.({
            uid: contact.uid,
            from_world_id: worldId,
            destination_world_id: contact.destination_world_id,
            ...(contact.dungeon_entrance
              ? { dungeon_entrance: contact.dungeon_entrance }
              : {}),
            ...(contact.arrival_position
              ? { arrival_position: contact.arrival_position }
              : {}),
          });
        }
      },
      onDungeonPortals: (opened, closed): void => {
        this.opts.onDungeonPortals?.(worldId, opened, closed);
      },
      onClosed: (summary: IWorldHandleClosedSummary): void => {
        this.opts.onWorldClosed?.(summary);
      },
      ...(this.opts.perf ? { perf: this.opts.perf } : {}),
      ...(this.opts.onPerfReport ? { onPerfReport: this.opts.onPerfReport } : {}),
      onTerminated: (): void => {
        // Only drop it if it is still the current handle for this world (a
        // replacement may already have been spawned).
        if (this.worlds.get(worldId) === handle) {
          this.worlds.delete(worldId);
        }
      },
    });
    this.worlds.set(worldId, handle);
    void handle.spawn();
    this.opts.logger.log(`Spawned worker for world '${worldId}'.`);
    return handle;
  }

  /**
   * The destination a pending world swap recorded for this player's next
   * join, consumed exactly once; null when none is pending (or it expired).
   */
  private takePendingSwapDestination(uid: string): IPendingWorldSwap | null {
    const pending = this.pendingSwaps.get(uid);
    if (!pending) {
      return null;
    }
    this.pendingSwaps.delete(uid);
    if (pending.expires_at_ms <= Date.now()) {
      return null;
    }
    return pending;
  }

  /**
   * Handle a validated playerJoin: resolve the requested character, verify it
   * belongs to the joining user, and place the socket into the default world —
   * or into the destination a pending world swap recorded for this player
   * (an admin `swapWorld` command or a portal contact; see
   * {@link initiateWorldSwap}) — or, for a character new to the server, into
   * the tutorial world (see tutorial-join-route.ts).
   */
  public async join(socket: IGameServerSocket, req: JoinGameRequest): Promise<void> {
    if (this.refuseJoinWhileShuttingDown(socket, req.uid)) {
      return;
    }
    let character: Character | null;
    try {
      character = await this.opts.characters.get(req.character_id);
    } catch (e: unknown) {
      const message: string = e instanceof Error ? e.message : String(e);
      this.opts.logger.error(
        `Failed to load character '${req.character_id}' for player '${req.uid}': ${message}`,
      );
      socket.emit("joinRejected", {
        reason: "Failed to load the requested character.",
      });
      return;
    }
    if (!character || character.owner_uid !== req.uid) {
      this.opts.logger.error(
        `Rejecting join from player '${req.uid}': character '${req.character_id}' ${character ? "belongs to a different user" : "does not exist"}.`,
      );
      socket.emit("joinRejected", {
        reason: "Requested character does not belong to the authenticated user.",
      });
      return;
    }

    let persisted_state: PersistedCharacterState | null =
      await this.loadPersistedCharacterState(req.uid, character.character_id);

    const pendingSwap: IPendingWorldSwap | null =
      this.takePendingSwapDestination(req.uid);
    // The tutorial: a new character goes in, and one stepping out through
    // its rift (or sent elsewhere) leaves it behind for good — set out
    // afresh, with what they carried in it wiped
    const tutorialStatus: CharacterTutorialStatus | null | undefined =
      await this.loadTutorialStatus(socket, req.uid, character.character_id);
    if (tutorialStatus === undefined) {
      return; // refused already
    }
    const route: TTutorialJoinRoute = resolveTutorialJoinRoute({
      status: tutorialStatus,
      policy: this.opts.tutorial ?? null,
      pending_swap: pendingSwap,
    });
    if (route.kind === "world" && route.finish) {
      try {
        await this.opts.characters.finishTutorial(character.character_id, route.finish);
      } catch (e: unknown) {
        const message: string = e instanceof Error ? e.message : String(e);
        this.opts.logger.error(
          `Failed to finish the tutorial of character '${character.character_id}' for player '${req.uid}': ${message}`,
        );
        socket.emit("joinRejected", {
          reason: "Failed to leave the tutorial. Try again shortly.",
        });
        return;
      }
      this.opts.logger.log(
        `Character '${character.name}' of player '${req.uid}' ${route.finish} the tutorial; they set out afresh.`,
      );
      persisted_state = null;
    } else if (
      tutorialStatus !== "pending" &&
      this.opts.tutorial &&
      persisted_state?.location?.world_id === this.opts.tutorial.world_id
    ) {
      // A save from the tutorial that landed after the character left it
      // behind (a slow write): it is the tutorial's, not theirs to keep
      persisted_state = null;
    }

    let worldId: string =
      route.kind === "tutorial" && this.opts.tutorial
        ? this.opts.tutorial.world_id
        : (pendingSwap?.world_id ?? this.opts.defaultWorldId);
    // A swap destination that is mid-deletion falls back to the default
    // world rather than bouncing the player with a rejection.
    if (
      route.kind === "world" &&
      worldId !== this.opts.defaultWorldId &&
      this.closingWorlds.has(worldId)
    ) {
      this.opts.logger.log(
        `Pending swap destination '${worldId}' for player '${req.uid}' is being deleted; joining the default world instead.`,
      );
      worldId = this.opts.defaultWorldId;
    }
    if (this.closingWorlds.has(worldId)) {
      this.opts.logger.log(
        `Rejecting join from player '${req.uid}': world '${worldId}' is being deleted.`,
      );
      socket.emit("joinRejected", {
        reason: "The world is currently being deleted. Try again shortly.",
      });
      return;
    }
    // Checked again: the server may have begun shutting down while the
    // character loaded, and a world spawned now would never be stopped
    if (this.refuseJoinWhileShuttingDown(socket, req.uid)) {
      return;
    }
    const handle = this.ensureWorld(worldId);
    handle.addPlayer();
    this.sockets.associate(socket.id, {
      world_id: worldId,
      uid: req.uid,
      character_id: character.character_id,
      character_name: character.name,
      character_appearance: character.appearance,
    });
    this.opts.onPlayersChanged?.();
    // The party they are in goes with them (the parties span worlds)
    const party_id: string | null = this.opts.getPlayerPartyId?.(req.uid) ?? null;
    // Enqueue the join before awaiting room membership so it is ordered ahead
    // of any later inputs from this socket.
    const resolved: WorldJoinRequest = {
      type: "join",
      uid: req.uid,
      character,
      persisted_state,
      // A portal that said where to arrive (a dungeon's way out) — unless
      // the swap fell back to another world
      ...(pendingSwap?.arrival_position && pendingSwap.world_id === worldId
        ? { arrival_position: pendingSwap.arrival_position }
        : {}),
      ...(this.godModePlayers.has(req.uid) ? { god_mode: true as const } : {}),
      ...(this.playerGameModes.has(req.uid)
        ? { game_mode: this.getPlayerGameMode(req.uid) }
        : {}),
      ...(party_id ? { party_id } : {}),
    };
    handle.sendInput({ type: "input", kind: "join", req: resolved });
    // Mark the start of this world session in the socket's event stream
    // before it can hear anything from the world: whatever reached it
    // before (the tail of the world it just left — a swap's leave is only
    // handled once the client has remounted) is from somewhere else, and
    // the client clears its world-scoped state on this event.
    socket.emit("worldJoined", {
      type: "worldJoined",
      uid: req.uid,
      character_id: character.character_id,
      world: worldId,
    } satisfies AnnounceWorldJoinedEvent);
    // The world room receives world-wide broadcasts; the per-player room
    // receives payloads targeted at this player (terrain chunk streaming).
    await socket.join(this.roomName(worldId));
    await socket.join(playerRoomName(worldId, req.uid));
    this.opts.logger.log(
      `Player '${req.uid}' joined world '${worldId}' as character '${character.name}' (socket '${socket.id}').`,
    );
  }

  /** Refuse a join (telling the socket) when the server is shutting down. */
  private refuseJoinWhileShuttingDown(socket: IGameServerSocket, uid: string): boolean {
    if (!this.shuttingDown) {
      return false;
    }
    this.opts.logger.log(`Rejecting join from player '${uid}': the server is shutting down.`);
    socket.emit("joinRejected", { reason: SERVER_SHUTTING_DOWN_JOIN_REJECTION });
    return true;
  }

  /**
   * Where a joining character stands with the tutorial: null when the
   * server runs no tutorial; undefined when it could not be read, in which
   * case the join has been refused (sending a new character past the
   * tutorial — or a seasoned one into it — on a database hiccup would be
   * for good).
   */
  private async loadTutorialStatus(
    socket: IGameServerSocket,
    uid: string,
    character_id: string,
  ): Promise<CharacterTutorialStatus | null | undefined> {
    if (!this.opts.tutorial) {
      return null;
    }
    try {
      return (await this.opts.characters.getTutorialStatus(character_id)) ?? null;
    } catch (e: unknown) {
      const message: string = e instanceof Error ? e.message : String(e);
      this.opts.logger.error(
        `Failed to load the tutorial status of character '${character_id}' for player '${uid}': ${message}`,
      );
      socket.emit("joinRejected", {
        reason: "Failed to load the requested character.",
      });
      return undefined;
    }
  }

  /**
   * What the character carried out of their last world, for the join to
   * resume from: waits for the save of the world they just left (if any)
   * so a rejoin never loads a stale row. A row that cannot be read (or
   * fails validation) is logged and treated as nothing persisted, so a
   * bad row never locks a character out of the game.
   */
  private async loadPersistedCharacterState(
    uid: string,
    character_id: string,
  ): Promise<PersistedCharacterState | null> {
    await this.pendingPlayerStateSaves.get(uid);
    try {
      return await this.opts.characterStates.get(character_id);
    } catch (e: unknown) {
      const message: string = e instanceof Error ? e.message : String(e);
      this.opts.logger.error(
        `Failed to load the persisted state of character '${character_id}' for player '${uid}'; joining with a fresh state: ${message}`,
      );
      return null;
    }
  }

  public move(socketId: string, input: ClientControlsInput): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds
      .get(association.world_id)
      ?.sendInput({ type: "input", kind: "move", input, received_at: Date.now() });
  }

  /**
   * Forward a melee attack into the socket's world. The uid is stamped from
   * the socket's association (established by the validated playerJoin), so a
   * client can never attack as someone else.
   */
  public meleeAttack(socketId: string, attack: MeleeAttackRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "meleeAttack",
      attack: { ...attack, uid: association.uid },
    });
  }

  /** Forward a spell cast into the socket's world (uid stamped, as above). */
  public castSpell(socketId: string, cast: CastSpellRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "castSpell",
      cast: { ...cast, uid: association.uid },
    });
  }

  /** Forward a block placement into the socket's world (uid stamped, as above). */
  public placeBlock(socketId: string, request: PlaceBlockRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "placeBlock",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward the start of a block break into the socket's world (uid stamped, as above). */
  public startBreakingBlock(
    socketId: string,
    request: StartBreakingBlockRequest,
  ): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "startBreakingBlock",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a block break being abandoned into the socket's world (uid stamped, as above). */
  public stopBreakingBlock(
    socketId: string,
    request: StopBreakingBlockRequest,
  ): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "stopBreakingBlock",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward tilling the ground into the socket's world (uid stamped, as above). */
  public tillSoil(socketId: string, request: TillSoilRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "tillSoil",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward sowing seeds into the socket's world (uid stamped, as above). */
  public plantSeed(socketId: string, request: PlantSeedRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "plantSeed",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a harvest into the socket's world (uid stamped, as above). */
  public harvestBlock(socketId: string, request: HarvestBlockRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "harvestBlock",
      request: { ...request, uid: association.uid },
    });
  }

  /**
   * Forward a chest transfer (the chest dialog) into the socket's world
   * (uid stamped, as above).
   */
  public chestTransfer(socketId: string, request: ChestTransferRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "chestTransfer",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward an inventory reorder into the socket's world (uid stamped, as above). */
  public moveInventoryItem(
    socketId: string,
    request: MoveInventoryItemRequest,
  ): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "moveInventoryItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward an equip into the socket's world (uid stamped, as above). */
  public equipItem(socketId: string, request: EquipItemRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "equipItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward an unequip into the socket's world (uid stamped, as above). */
  public unequipItem(socketId: string, request: UnequipItemRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "unequipItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward the held hotbar slot into the socket's world (uid stamped, as above). */
  public selectHeldItem(socketId: string, request: SelectHeldItemRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "selectHeldItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a bow draw into the socket's world (uid stamped, as above). */
  public startDrawingBow(socketId: string, request: StartDrawingBowRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "startDrawingBow",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a bow release into the socket's world (uid stamped, as above). */
  public releaseBow(socketId: string, request: ReleaseBowRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "releaseBow",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a skill point spend into the socket's world (uid stamped, as above). */
  public spendSkillPoint(socketId: string, request: SpendSkillPointRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "spendSkillPoint",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a skill tree reset into the socket's world (uid stamped, as above). */
  public resetSkillTree(socketId: string, request: ResetSkillTreeRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "resetSkillTree",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a weapon ability binding into the socket's world (uid stamped, as above). */
  public setItemAbility(socketId: string, request: SetItemAbilityRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "setItemAbility",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward an item drop into the socket's world (uid stamped, as above). */
  public dropInventoryItem(
    socketId: string,
    request: DropInventoryItemRequest,
  ): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "dropInventoryItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward an eat-item request into the socket's world (uid stamped, as above). */
  public consumeInventoryItem(
    socketId: string,
    request: ConsumeInventoryItemRequest,
  ): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "consumeInventoryItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a craft request into the socket's world (uid stamped, as above). */
  public craftItem(socketId: string, request: CraftItemRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "craftItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a talk to an NPC into the socket's world (uid stamped, as above). */
  public talkToNpc(socketId: string, request: TalkToNpcRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "talkToNpc",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a shearing into the socket's world (uid stamped, as above). */
  public shearMob(socketId: string, request: ShearMobRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "shearMob",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a cast of a fishing line into the socket's world (uid stamped, as above). */
  public castFishingLine(socketId: string, request: CastFishingLineRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "castFishingLine",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward reeling a fishing line in into the socket's world (uid stamped, as above). */
  public reelFishingLine(socketId: string, request: ReelFishingLineRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "reelFishingLine",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a bed made the spawn point into the socket's world (uid stamped, as above). */
  public sleepInBed(socketId: string, request: SleepInBedRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "sleepInBed",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a dyeing into the socket's world (uid stamped, as above). */
  public dyeItem(socketId: string, request: DyeItemRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "dyeItem",
      request: { ...request, uid: association.uid },
    });
  }

  /** Forward a reply to an NPC into the socket's world (uid stamped, as above). */
  public chooseDialogOption(socketId: string, request: ChooseDialogOptionRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "chooseDialogOption",
      request: { ...request, uid: association.uid },
    });
  }

  /**
   * Forward a player's request to kill their own character into the
   * socket's world (uid stamped, as above — a player can only ever kill
   * themselves this way).
   */
  public suicide(socketId: string, request: SuicideRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "suicide",
      request: { ...request, uid: association.uid },
    });
  }

  /**
   * Forward an emote into the socket's world (uid stamped, as above — a
   * player can only ever emote as themselves).
   */
  public playEmote(socketId: string, request: PlayEmoteRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "playEmote",
      request: { ...request, uid: association.uid },
    });
  }

  /**
   * Forward a terrain query into the socket's world. The uid is stamped from
   * the socket's association (like the combat actions), so the query is
   * answered to the requesting player's room and bounded around *their*
   * position; is_admin is resolved by the caller (socket layer), since only
   * the main thread can reach the admin store.
   */
  public queryTerrain(
    socketId: string,
    query: QueryTerrainRequest,
    is_admin: boolean = false,
  ): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "queryTerrain",
      query: { ...query, uid: association.uid, is_admin },
    });
  }

  /** Handle a playerLeave or disconnect for a socket. */
  public leave(socket: IGameServerSocket): void {
    const association = this.sockets.remove(socket.id);
    if (!association) {
      return;
    }
    this.opts.onPlayersChanged?.();
    void socket.leave(this.roomName(association.world_id));
    void socket.leave(playerRoomName(association.world_id, association.uid));
    const handle = this.worlds.get(association.world_id);
    if (!handle) {
      return;
    }
    // Their next join waits for what they carried out to be written;
    // registered before the leave is sent so the world's report can never
    // beat the wait
    const saved: Promise<void> = handle.awaitPlayerStateSaved(association.uid);
    this.pendingPlayerStateSaves.set(association.uid, saved);
    void saved.finally((): void => {
      if (this.pendingPlayerStateSaves.get(association.uid) === saved) {
        this.pendingPlayerStateSaves.delete(association.uid);
      }
    });
    handle.sendInput({
      type: "input",
      kind: "leave",
      uid: association.uid,
    });
    handle.removePlayer();
    this.opts.logger.log(
      `Player '${association.uid}' left world '${association.world_id}' (socket '${socket.id}').`,
    );
  }

  /**
   * Character the socket joined its world with, or null if the socket has not
   * joined a world (e.g. it is still sitting in the lobby).
   */
  public getSocketCharacter(
    socketId: string,
  ): IJoinedCharacterReference | null {
    const association = this.sockets.getAssociation(socketId);
    if (
      !association?.character_id ||
      !association.character_name ||
      !association.character_appearance
    ) {
      return null;
    }
    return {
      character_id: association.character_id,
      character_name: association.character_name,
      character_appearance: association.character_appearance,
    };
  }

  /** World a socket has joined, or null while it sits in the lobby. */
  public getSocketWorldId(socketId: string): string | null {
    return this.sockets.getAssociation(socketId)?.world_id ?? null;
  }

  /**
   * The player a socket is playing as (uid, world, character name), or null
   * while it sits in the lobby. What "me" resolves to for an admin's
   * per-player command.
   */
  public getSocketPlayer(socketId: string): IConnectedPlayer | null {
    const association = this.sockets.getAssociation(socketId);
    if (!association?.character_name) {
      return null;
    }
    return {
      uid: association.uid,
      world_id: association.world_id,
      character_name: association.character_name,
    };
  }

  /**
   * Find a player in any world by uid or by the character name other players
   * see them as (case-insensitive; names are unique). Only players currently
   * playing count — a user sitting in the lobby has no character, no world
   * and nothing to heal. Null when nobody matches.
   */
  public findConnectedPlayer(target: string): IConnectedPlayer | null {
    const wanted: string = target.trim().toLowerCase();
    if (!wanted) {
      return null;
    }
    for (const [, association] of this.sockets.entries()) {
      if (!association.character_name) {
        continue;
      }
      if (
        association.uid === target ||
        association.character_name.toLowerCase() === wanted
      ) {
        return {
          uid: association.uid,
          world_id: association.world_id,
          character_name: association.character_name,
        };
      }
    }
    return null;
  }

  /**
   * The player `uid` as they are playing — their character's name and the
   * world they are in — or null while they play in no world (in the
   * lobby, or gone).
   */
  public getConnectedPlayer(uid: string): IConnectedPlayer | null {
    for (const [, association] of this.sockets.entries()) {
      if (association.uid === uid && association.character_name) {
        return {
          uid,
          world_id: association.world_id,
          character_name: association.character_name,
        };
      }
    }
    return null;
  }

  /**
   * Tell every world `uid` plays in which party they are in now (null:
   * none). The party controller keeps the parties; a world they join
   * later hears it with the join (`getPlayerPartyId`).
   */
  public setPlayerParty(uid: string, party_id: string | null): void {
    const told: Set<string> = new Set();
    for (const [, association] of this.sockets.entries()) {
      if (association.uid !== uid || told.has(association.world_id)) {
        continue;
      }
      told.add(association.world_id);
      this.worlds.get(association.world_id)?.setPlayerParty(uid, party_id);
    }
  }

  /** The tutorial world's id, when the server runs a tutorial. */
  public get tutorialWorldId(): string | null {
    return this.opts.tutorial?.world_id ?? null;
  }

  /** Whether a player is in god mode (whatever world they are in). */
  public isPlayerInGodMode(uid: string): boolean {
    return this.godModePlayers.has(uid);
  }

  /**
   * Remember a player's god mode for every world they join from now on (the
   * world they are in is told by the `setGodMode` command itself).
   */
  public setPlayerGodMode(uid: string, enabled: boolean): void {
    if (enabled) {
      this.godModePlayers.add(uid);
    } else {
      this.godModePlayers.delete(uid);
    }
  }

  /** The game mode a player is in (whatever world they are in). */
  public getPlayerGameMode(uid: string): GameModeId {
    return this.playerGameModes.get(uid) ?? DEFAULT_GAME_MODE_ID;
  }

  /**
   * Remember a player's game mode for every world they join from now on
   * (the world they are in is told by the `setGameMode` command itself).
   */
  public setPlayerGameMode(uid: string, game_mode: GameModeId): void {
    if (game_mode === DEFAULT_GAME_MODE_ID) {
      this.playerGameModes.delete(uid);
    } else {
      this.playerGameModes.set(uid, game_mode);
    }
    // Whether the player list may say where they are follows the mode
    this.opts.onPlayersChanged?.();
  }

  /**
   * Run an admin per-player command in the named world and resolve with the
   * game loop's answer (see WorldHandle.runAdminPlayerCommand). A world that
   * is not running answers `world_unavailable` — there is nobody in it to
   * act on anyway.
   */
  public runAdminPlayerCommand(
    worldId: string,
    spec: TAdminPlayerCommandSpec,
  ): Promise<TAdminPlayerCommandResult> {
    const handle = this.worlds.get(worldId);
    if (!handle) {
      return Promise.resolve({
        request_id: crypto.randomUUID(),
        ok: false,
        code: "world_unavailable",
      });
    }
    return handle.runAdminPlayerCommand(spec);
  }

  /**
   * Start moving a player from one world to another: record where their next
   * join should land and tell their socket(s) via `worldSwapped`, prompting
   * the client to leave and rejoin in place. Nothing is torn down here — the
   * player's own leave (part of the client's remount) runs the normal exit
   * path, and a client that never rejoins simply stays put until the pending
   * destination expires.
   *
   * Returns false without side effects when the swap cannot start: the
   * player is not (or no longer — a stale portal report) in the source
   * world, the destination equals the source, the destination is the
   * tutorial world (nobody is ever sent back into it), the destination is
   * being deleted, or a swap for this player is already pending. That last check
   * is what absorbs the portal re-reports that keep arriving while the
   * player stands in the portal waiting for their client to remount.
   *
   * In insecure dev mode one uid may have several sockets in the world; all
   * of them are told, but the single pending destination is consumed by
   * whichever rejoins first (the rest land in the default world).
   */
  public initiateWorldSwap(opts: IInitiateWorldSwapOpts): boolean {
    const { uid, from_world_id, to_world_id, reason } = opts;
    if (to_world_id === from_world_id) {
      return false;
    }
    // There is no way back into the tutorial: only a new character's join
    // ever lands there
    if (this.opts.tutorial && to_world_id === this.opts.tutorial.world_id) {
      return false;
    }
    if (this.closingWorlds.has(to_world_id)) {
      return false;
    }
    const now: number = Date.now();
    const pending = this.pendingSwaps.get(uid);
    if (pending && pending.expires_at_ms > now) {
      return false;
    }
    const targets: IGameServerSocket[] = [];
    for (const [socketId, association] of this.sockets.entries()) {
      if (association.uid !== uid || association.world_id !== from_world_id) {
        continue;
      }
      const socket = this.opts.server.of("/").sockets.get(socketId);
      if (socket) {
        targets.push(socket);
      }
    }
    if (targets.length === 0) {
      return false;
    }
    this.pendingSwaps.set(uid, {
      world_id: to_world_id,
      ...(opts.arrival_position ? { arrival_position: opts.arrival_position } : {}),
      ...(opts.completes_tutorial ? { completes_tutorial: true as const } : {}),
      expires_at_ms: now + PENDING_WORLD_SWAP_TTL_MS,
    });
    const event: AnnounceWorldSwappedEvent = {
      type: "worldSwapped",
      world: to_world_id,
      from_world: from_world_id,
      reason,
    };
    for (const socket of targets) {
      socket.emit("worldSwapped", event);
    }
    this.opts.logger.log(
      `Player '${uid}' is being moved from world '${from_world_id}' to world '${to_world_id}' (${reason}).`,
    );
    return true;
  }

  /**
   * Rebase a world's clock, if that world currently has a worker. Returns
   * false when it does not — the caller has already persisted the new time, so
   * the world will start there the next time it is loaded.
   */
  public setWorldTimeEpoch(
    worldId: string,
    world_time_epoch_ms: number,
  ): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.setWorldTimeEpoch(world_time_epoch_ms);
    return true;
  }

  /**
   * Kick every player out of a world and tear its worker down, for an admin
   * deleting the world. Each socket in the world is dropped from the world's
   * room and has its association removed; the worker is then closed and
   * awaited, so when this resolves no more terrain/block writes for the
   * world are in flight. New joins into the world are refused until
   * {@link releaseWorld} is called (after the caller has finished the
   * database side of the deletion).
   *
   * The kicked sockets are *not* told anything here: the deletion is still
   * in progress, so where they should go (the lobby, or the regenerated
   * world) is not yet known. Returns their socket ids so the caller can tell
   * them via {@link notifyWorldDeleted} once the deletion has completed.
   */
  public async closeWorld(worldId: string): Promise<readonly string[]> {
    this.closingWorlds.add(worldId);
    const roomName: string = this.roomName(worldId);
    const kicked: string[] = [];
    for (const [socketId, association] of this.sockets.entries()) {
      if (association.world_id !== worldId) {
        continue;
      }
      this.sockets.remove(socketId);
      kicked.push(socketId);
      const socket = this.opts.server.of("/").sockets.get(socketId);
      void socket?.leave(roomName);
      void socket?.leave(playerRoomName(worldId, association.uid));
    }
    const handle = this.worlds.get(worldId);
    if (handle) {
      await handle.close();
    }
    if (kicked.length > 0) {
      this.opts.onPlayersChanged?.();
      this.opts.logger.log(
        `Kicked ${kicked.length} player(s) out of world '${worldId}' for its deletion.`,
      );
    }
    return kicked;
  }

  /** Allow joins into a world id again once its deletion has completed. */
  public releaseWorld(worldId: string): void {
    this.closingWorlds.delete(worldId);
  }

  /**
   * Whether a world is mid-deletion (between {@link closeWorld} and
   * {@link releaseWorld}), so nothing may join or re-create it yet.
   */
  public isClosingWorld(worldId: string): boolean {
    return this.closingWorlds.has(worldId);
  }

  /**
   * Tell sockets kicked by a world deletion that the world is gone and where
   * they go next (see {@link closeWorld} — the event is deliberately sent
   * after the deletion has completed, so a client that immediately rejoins
   * the destination world is never refused by the deletion-in-progress
   * guard). Sockets that disconnected while the deletion ran are skipped.
   */
  public notifyWorldDeleted(
    socketIds: readonly string[],
    event: AnnounceWorldDeletedEvent,
  ): void {
    for (const socketId of socketIds) {
      this.opts.server.of("/").sockets.get(socketId)?.emit("worldDeleted", event);
    }
  }

  /**
   * Ask every running world to save the players whose state changed since
   * it last saved them (the periodic autosave, see player-autosave-timer.ts).
   * Returns how many worlds were asked.
   */
  public autosaveNow(): number {
    if (this.shuttingDown) {
      return 0;
    }
    let asked: number = 0;
    for (const handle of this.worlds.values()) {
      if (handle.requestAutosave()) {
        asked++;
      }
    }
    return asked;
  }

  /** Whether {@link shutdown} has begun. */
  public get isShuttingDown(): boolean {
    return this.shuttingDown;
  }

  /**
   * Stop every world for the server going down: joins are refused from now
   * on, and each world is closed like a deletion would — its loop stops,
   * everyone still in it has their state saved, and its queued writes are
   * flushed. Resolves once all of that has settled (each world's worker gets
   * the handle's usual grace to acknowledge before it is terminated).
   * The players' sockets are left connected: the host disconnects them once
   * this resolves.
   */
  public async shutdown(): Promise<IWorldManagerShutdownSummary> {
    this.shuttingDown = true;
    const handles: WorldHandle[] = [...this.worlds.values()];
    let players: number = 0;
    for (const [socketId, association] of this.sockets.entries()) {
      this.sockets.remove(socketId);
      players++;
      const socket = this.opts.server.of("/").sockets.get(socketId);
      void socket?.leave(this.roomName(association.world_id));
      void socket?.leave(playerRoomName(association.world_id, association.uid));
    }
    await Promise.all(handles.map((handle: WorldHandle) => handle.close()));
    // Every save a rejoin could have waited on has settled with its world
    this.pendingPlayerStateSaves.clear();
    return { worlds: handles.length, players };
  }

  /** Ids of worlds with a live (spawning or running) worker. */
  public get activeWorldIds(): readonly string[] {
    return [...this.worlds.keys()];
  }

  /** Ids of worlds whose worker is running and has loaded its row. */
  public listLoadedWorldIds(): readonly string[] {
    return [...this.worlds.values()]
      .filter((handle) => handle.isActive && handle.atmosphere !== null)
      .map((handle) => handle.worldId);
  }

  /**
   * Switch a world's weather (an admin's `setWeather`), if that world has a
   * running worker and its atmosphere can have the condition. Weather is
   * live state, so there is nothing to persist for a world that is not
   * loaded — it starts in its atmosphere's initial weather when it boots.
   */
  public setWorldWeather(
    worldId: string,
    weather: WeatherCondition,
  ): "applied" | "unsupported" | "not_loaded" {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive || handle.atmosphere === null) {
      return "not_loaded";
    }
    if (
      !atmosphereSupportsWeather(
        getAtmosphereTypeDefinition(handle.atmosphere),
        weather,
      )
    ) {
      return "unsupported";
    }
    handle.setWeather(weather);
    return "applied";
  }

  /**
   * Push a new mob spawning setting into a world's running worker (an
   * admin's `setMobSpawning`). Returns true when the world has a worker to
   * push it into, false when it does not — the caller has already persisted
   * the setting, so the world will start with it the next time it is
   * loaded.
   */
  public setWorldMobSpawning(
    worldId: string,
    mob_spawning: MobSpawningSetting,
  ): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.setMobSpawning(mob_spawning);
    return true;
  }

  /**
   * Push a new inventory-on-death rule into a world's running worker (an
   * admin's `setInventoryOnDeath`). Returns true when the world has a
   * worker to push it into, false when it does not — the caller has already
   * persisted the rule, so the world will start with it the next time it
   * is loaded.
   */
  public setWorldInventoryOnDeath(
    worldId: string,
    inventory_on_death: InventoryOnDeathSetting,
  ): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.setInventoryOnDeath(inventory_on_death);
    return true;
  }

  /**
   * Push a new building setting into a world's running worker (an admin's
   * `setBuilding`). Returns true when the world has a worker to push it
   * into, false when it does not — the caller has already persisted the
   * setting, so the world will start with it the next time it is loaded.
   */
  public setWorldBuilding(worldId: string, building: BuildingSetting): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.setBuilding(building);
    return true;
  }

  /**
   * Push a new PvP setting into a world's running worker (an admin's
   * `setPvp`). Returns true when the world has a worker to push it into,
   * false when it does not — the caller has already persisted the setting,
   * so the world will start with it the next time it is loaded.
   */
  public setWorldPvp(worldId: string, pvp: PvpSetting): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.setPvp(pvp);
    return true;
  }

  /**
   * Push a new dungeon portal setting into a world's running worker (an
   * admin's `setDungeonPortals`; disabling closes its open rifts). Returns
   * true when the world has a worker to push it into, false when it does
   * not — the caller has already persisted the setting.
   */
  public setWorldDungeonPortals(
    worldId: string,
    dungeon_portals: DungeonPortalsSetting,
  ): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.setDungeonPortals(dungeon_portals);
    return true;
  }

  /**
   * Close the rift to a dungeon world in the world it stands in, if that
   * world is running (its rifts are gone with it otherwise).
   */
  public closeDungeonPortal(worldId: string, dungeon_world_id: string): boolean {
    const handle = this.worlds.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    handle.closeDungeonPortal(dungeon_world_id);
    return true;
  }

  public getWorld(worldId: string): WorldHandle | undefined {
    return this.worlds.get(worldId);
  }
}

export default WorldManager;
