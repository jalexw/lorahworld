// WorldHandles.ts
//
// The live worlds on the main thread: one WorldHandle per world with a
// worker, spawned lazily on the first join and dropped once its worker is
// gone (see WorldHandle) — and the worlds being deleted, which nothing may
// join or re-create until the deletion completes.

import type { IPortalContact } from "@lorahworld/common/GameState";
import WorldHandle, { type IWorldHandleClosedSummary } from "../WorldHandle";
import { worldRoomName } from "../room-names";
import type { IWorldManagerOpts } from "./IWorldManagerOpts";
import { portalWorldSwapRequest } from "./world-swap";

export const DEFAULT_WORLD_IDLE_SHUTDOWN_MS = 15_000 as const satisfies number;

export class WorldHandles {
  private readonly opts: IWorldManagerOpts;
  private readonly idleShutdownMs: number;
  private readonly handles: Map<string, WorldHandle> = new Map();
  // Worlds an admin is currently deleting: joins into them are refused until
  // the deletion completes (release), so a join racing the deletion can
  // never spin up a fresh worker over half-deleted database rows.
  private readonly closing: Set<string> = new Set();

  public constructor(opts: IWorldManagerOpts) {
    this.opts = opts;
    this.idleShutdownMs = opts.idleShutdownMs ?? DEFAULT_WORLD_IDLE_SHUTDOWN_MS;
  }

  public get(worldId: string): WorldHandle | undefined {
    return this.handles.get(worldId);
  }

  /** Every handle, spawning, running or closing. */
  public all(): WorldHandle[] {
    return [...this.handles.values()];
  }

  /** Ids of worlds with a live (spawning or running) worker. */
  public get ids(): readonly string[] {
    return [...this.handles.keys()];
  }

  /** Ids of worlds whose worker is running and has loaded its row. */
  public loadedIds(): readonly string[] {
    return this.all()
      .filter((handle: WorldHandle) => handle.isActive && handle.atmosphere !== null)
      .map((handle: WorldHandle) => handle.worldId);
  }

  /** Writes queued for Postgres and not yet settled, across every world. */
  public get pendingWrites(): number {
    let total: number = 0;
    for (const handle of this.handles.values()) {
      total += handle.pendingWrites;
    }
    return total;
  }

  /**
   * Hand `apply` the world's running worker; false when it has none (the
   * caller has persisted whatever it changes, so a world not loaded starts
   * with it the next time it is).
   */
  public withRunning(worldId: string, apply: (handle: WorldHandle) => void): boolean {
    const handle: WorldHandle | undefined = this.handles.get(worldId);
    if (!handle?.isActive) {
      return false;
    }
    apply(handle);
    return true;
  }

  /** The world's live handle, spawning its worker if it has none. */
  public ensure(worldId: string): WorldHandle {
    const existing: WorldHandle | undefined = this.handles.get(worldId);
    if (existing && existing.isActive) {
      return existing;
    }
    const opts: IWorldManagerOpts = this.opts;
    const handle: WorldHandle = new WorldHandle({
      worldId,
      server: opts.server,
      roomName: worldRoomName(worldId),
      runtime: opts.runtime,
      config: opts.config,
      logger: opts.logger,
      idleShutdownMs: this.idleShutdownMs,
      onPortalContacts: (contacts: readonly IPortalContact[]): void => {
        for (const contact of contacts) {
          opts.onPortalContact?.(portalWorldSwapRequest(worldId, contact));
        }
      },
      onDungeonPortals: (opened, closed): void => {
        opts.onDungeonPortals?.(worldId, opened, closed);
      },
      onClosed: (summary: IWorldHandleClosedSummary): void => {
        opts.onWorldClosed?.(summary);
      },
      ...(opts.perf ? { perf: opts.perf } : {}),
      ...(opts.onPerfReport ? { onPerfReport: opts.onPerfReport } : {}),
      onTerminated: (): void => {
        // Only drop it if it is still the current handle for this world (a
        // replacement may already have been spawned).
        if (this.handles.get(worldId) === handle) {
          this.handles.delete(worldId);
        }
      },
    });
    this.handles.set(worldId, handle);
    void handle.spawn();
    opts.logger.log(`Spawned worker for world '${worldId}'.`);
    return handle;
  }

  /** Refuse joins into the world until {@link release}: it is being deleted. */
  public beginClosing(worldId: string): void {
    this.closing.add(worldId);
  }

  public release(worldId: string): void {
    this.closing.delete(worldId);
  }

  public isClosing(worldId: string): boolean {
    return this.closing.has(worldId);
  }
}

export default WorldHandles;
