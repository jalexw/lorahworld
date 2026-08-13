// WorldManager.ts
//
// Owns the set of live worlds on the main thread. Worlds are spawned lazily on
// the first join and torn down once empty (see WorldHandle). The manager routes
// each socket's inputs to the worker for the world it joined, keyed by a
// socket -> { world_id, uid } association.

import type { Socket } from "socket.io";
import type { JoinGameRequest, WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type {
  BreakBlockRequest,
  CastSpellRequest,
  MeleeAttackRequest,
  PlaceBlockRequest,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  Character,
  PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { LorahworldServer } from "@/lorahworld-server";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import SocketUserMap from "@/SocketUserMap";
import WorldHandle from "./WorldHandle";
import type { IWorldRuntime } from "./world-runtime";

export const DEFAULT_WORLD_IDLE_SHUTDOWN_MS = 15_000 as const satisfies number;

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

export interface IWorldManagerOpts {
  server: LorahworldServer;
  config: LorahworldServerConfig;
  // The single world every socket joins (there is currently no way to choose).
  defaultWorldId: string;
  runtime: IWorldRuntime;
  // Resolves the character a join request names (and enforces ownership).
  characters: ICharacterStore;
  logger: ILogger;
  // Grace period after the last player leaves before the worker is torn down.
  idleShutdownMs?: number;
}

export class WorldManager {
  private readonly opts: IWorldManagerOpts;
  private readonly worlds: Map<string, WorldHandle> = new Map();
  private readonly sockets: SocketUserMap = new SocketUserMap();
  private readonly idleShutdownMs: number;

  public constructor(opts: IWorldManagerOpts) {
    this.opts = opts;
    this.idleShutdownMs = opts.idleShutdownMs ?? DEFAULT_WORLD_IDLE_SHUTDOWN_MS;
  }

  private roomName(worldId: string): string {
    return `world:${worldId}`;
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
   * Handle a validated playerJoin: resolve the requested character, verify it
   * belongs to the joining user, and place the socket into the default world.
   */
  public async join(socket: Socket, req: JoinGameRequest): Promise<void> {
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

    const worldId: string = this.opts.defaultWorldId;
    const handle = this.ensureWorld(worldId);
    handle.addPlayer();
    this.sockets.associate(socket.id, {
      world_id: worldId,
      uid: req.uid,
      character_id: character.character_id,
      character_name: character.name,
      character_appearance: character.appearance,
    });
    // Enqueue the join before awaiting room membership so it is ordered ahead
    // of any later inputs from this socket.
    const resolved: WorldJoinRequest = {
      type: "join",
      uid: req.uid,
      character,
    };
    handle.sendInput({ type: "input", kind: "join", req: resolved });
    await socket.join(this.roomName(worldId));
    this.opts.logger.log(
      `Player '${req.uid}' joined world '${worldId}' as character '${character.name}' (socket '${socket.id}').`,
    );
  }

  public move(socketId: string, input: ClientControlsInput): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds
      .get(association.world_id)
      ?.sendInput({ type: "input", kind: "move", input });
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

  /** Forward a block break into the socket's world (uid stamped, as above). */
  public breakBlock(socketId: string, request: BreakBlockRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds.get(association.world_id)?.sendInput({
      type: "input",
      kind: "breakBlock",
      request: { ...request, uid: association.uid },
    });
  }

  public queryTerrain(socketId: string, query: QueryTerrainRequest): void {
    const association = this.sockets.getAssociation(socketId);
    if (!association) {
      return;
    }
    this.worlds
      .get(association.world_id)
      ?.sendInput({ type: "input", kind: "queryTerrain", query });
  }

  /** Handle a playerLeave or disconnect for a socket. */
  public leave(socket: Socket): void {
    const association = this.sockets.remove(socket.id);
    if (!association) {
      return;
    }
    void socket.leave(this.roomName(association.world_id));
    const handle = this.worlds.get(association.world_id);
    if (!handle) {
      return;
    }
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

  /** Ids of worlds with a live (spawning or running) worker. */
  public get activeWorldIds(): readonly string[] {
    return [...this.worlds.keys()];
  }

  public getWorld(worldId: string): WorldHandle | undefined {
    return this.worlds.get(worldId);
  }
}

export default WorldManager;
