// WorldManager.ts
//
// Owns the set of live worlds on the main thread. Worlds are spawned lazily on
// the first join and torn down once empty (see WorldHandle). The manager routes
// each socket's inputs to the worker for the world it joined, keyed by a
// socket -> { world_id, username } association.

import type { Socket } from "socket.io";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { LorahworldServer } from "@/lorahworld-server";
import SocketUserMap from "@/SocketUserMap";
import WorldHandle from "./WorldHandle";
import resolveWorldId from "./resolve-world-id";
import type { IWorldRuntime } from "./world-runtime";

export const DEFAULT_WORLD_IDLE_SHUTDOWN_MS = 15_000 as const satisfies number;

export interface IWorldManagerOpts {
  server: LorahworldServer;
  baseConfig: LorahworldServerConfig;
  // The world a socket joins when it does not request a specific one.
  defaultWorldId: string;
  runtime: IWorldRuntime;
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
      baseConfig: this.opts.baseConfig,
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

  /** Handle a validated playerJoin: resolve the world, spawn it if needed. */
  public async join(socket: Socket, req: JoinGameRequest): Promise<void> {
    const worldId: string = resolveWorldId(
      socket.handshake.query?.["world_id"],
      this.opts.defaultWorldId,
      this.opts.logger,
    );
    const handle = this.ensureWorld(worldId);
    handle.addPlayer();
    this.sockets.associate(socket.id, { world_id: worldId, username: req.username });
    // Enqueue the join before awaiting room membership so it is ordered ahead
    // of any later inputs from this socket.
    handle.sendInput({ type: "input", kind: "join", req });
    await socket.join(this.roomName(worldId));
    this.opts.logger.log(
      `Player '${req.username}' joined world '${worldId}' (socket '${socket.id}').`,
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
      username: association.username,
    });
    handle.removePlayer();
    this.opts.logger.log(
      `Player '${association.username}' left world '${association.world_id}' (socket '${socket.id}').`,
    );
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
