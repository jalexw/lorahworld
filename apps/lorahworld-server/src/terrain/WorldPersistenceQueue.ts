// WorldPersistenceQueue.ts
//
// The single background write queue for one world's persisted state:
// freshly generated terrain chunks, player block edits, the state of
// players leaving the world (their inventory, stats, vitals and location,
// keyed by character) AND, in a dungeon world, the dungeon's progress. They used to be
// two independent serial queues, which raced each other on the
// `world_blocks` table — a player breaking a freshly generated tree block
// could have the break's DELETE run before the chunk's INSERT, silently
// resurrecting the block on the next world boot. One queue applies every
// write in the order the game loop produced it, so that can no longer
// happen.
//
// Writes never block the game loop: the synchronous tick enqueues, and the
// chain runs in the background. Every write is idempotent (chunk saves
// insert-if-absent, edits upsert/delete), so a failed write is retried with
// backoff before being dropped — and because retries run inside the serial
// chain, a retried write can never be overtaken by a later one.

import type { ChunkCoordinates } from "@lorahworld/common/ChunkCoordinates";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import type {
  TPersistedBlockEdit,
  WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { IPlayerStateSnapshot } from "@lorahworld/common/GameState";
import type { WorldDungeonProgress } from "@lorahworld/common/Dungeons";

export type TSaveChunkTerrainFn = (
  chunk: ChunkCoordinates,
  terrains: readonly TerrainDefinition[],
  blocks: readonly WorldBlockDefinition[],
) => Promise<void>;

export type TPersistBlockEditFn = (edit: TPersistedBlockEdit) => Promise<void>;

export type TPersistPlayerStateFn = (
  snapshot: IPlayerStateSnapshot,
) => Promise<void>;

export type TPersistDungeonProgressFn = (
  progress: WorldDungeonProgress,
) => Promise<void>;

/**
 * Waits between retry attempts for a failed write. Chosen to ride out a
 * transient database blip without stalling the queue behind a dead database
 * for long (the world's in-memory state stays authoritative either way).
 */
export const DEFAULT_PERSISTENCE_RETRY_DELAYS_MS = [
  250, 1_000, 4_000,
] as const satisfies readonly number[];

export interface IWorldPersistenceQueueOpts {
  saveChunk: TSaveChunkTerrainFn;
  persistBlockEdit: TPersistBlockEditFn;
  persistPlayerState: TPersistPlayerStateFn;
  /**
   * Saves a dungeon world's progress (its slain roster, whether it is
   * cleared); only dungeon worlds ever enqueue it. Optional for queues that
   * never serve a dungeon (tests).
   */
  persistDungeonProgress?: TPersistDungeonProgressFn;
  logger: ILogger;
  /**
   * Waits between retries of a failed write; the write is attempted once
   * plus once per entry, then dropped with an error log. Injectable so tests
   * do not sleep.
   */
  retryDelaysMs?: readonly number[];
}

/** What a block edit's write is called in the queue's logs. */
function describeBlockEdit(edit: TPersistedBlockEdit): string {
  switch (edit.kind) {
    case "blockPlaced":
      return `block placement at (${edit.block.position.join(",")})`;
    case "blockBroken":
      return `block break at (${edit.position.join(",")})`;
    case "blockUpdated":
      return `block update at (${edit.block.position.join(",")})`;
    case "mapEdited":
      return `map edit by '${edit.by_uid}' (${edit.placed.length} placed, ${edit.broken.length} broken, ${edit.terrain.length} terrain tiles)`;
  }
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve): void => {
    setTimeout(resolve, ms);
  });
}

export class WorldPersistenceQueue {
  private readonly opts: IWorldPersistenceQueueOpts;
  private readonly retryDelaysMs: readonly number[];
  private tail: Promise<void> = Promise.resolve();
  private pending: number = 0;

  public constructor(opts: IWorldPersistenceQueueOpts) {
    this.opts = opts;
    this.retryDelaysMs = opts.retryDelaysMs ?? DEFAULT_PERSISTENCE_RETRY_DELAYS_MS;
  }

  /** Number of writes that have been enqueued but not yet settled */
  public get pendingWrites(): number {
    return this.pending;
  }

  /** Persist a freshly generated chunk (terrain + its generated blocks). */
  public enqueueChunk(
    chunk: ChunkCoordinates,
    terrains: readonly TerrainDefinition[],
    blocks: readonly WorldBlockDefinition[] = [],
  ): void {
    this.push(`terrain chunk '${chunk.chunk_id}'`, () =>
      this.opts.saveChunk(chunk, terrains, blocks),
    );
  }

  /**
   * Persist block edits (player placements and breaks, growing blocks
   * changing stage, a map editor's prefabs and strokes of the terrain
   * brush), in the order the game loop applied them.
   */
  public enqueueBlockEdits(edits: readonly TPersistedBlockEdit[]): void {
    for (const edit of edits) {
      this.push(describeBlockEdit(edit), () => this.opts.persistBlockEdit(edit));
    }
  }

  /**
   * Persist what a departing player carried out, for their character's
   * next join. Resolves once the write has settled (written, or dropped
   * after its retries): the manager holds that player's next join until
   * then so a quick rejoin (a world swap) never loads a stale row.
   */
  public enqueuePlayerState(snapshot: IPlayerStateSnapshot): Promise<void> {
    return this.push(
      `state of character '${snapshot.character_id}' (player '${snapshot.uid}')`,
      () => this.opts.persistPlayerState(snapshot),
    );
  }

  /**
   * Persist a dungeon's progress (see `@lorahworld/common/Dungeons`), in
   * game-loop order with the world's other writes.
   */
  public enqueueDungeonProgress(progress: WorldDungeonProgress): void {
    const persist = this.opts.persistDungeonProgress;
    if (!persist) {
      return;
    }
    this.push(
      `dungeon progress (${progress.slain_spawn_ids.length} slain${progress.cleared ? ", cleared" : ""})`,
      () => persist(progress),
    );
  }

  /** Resolves once every write enqueued so far has settled */
  public async flush(): Promise<void> {
    await this.tail;
  }

  /** Chain a write onto the queue; resolves once that write has settled. */
  private push(label: string, run: () => Promise<void>): Promise<void> {
    this.pending++;
    const settled: Promise<void> = this.tail
      .then(() => this.runWithRetries(label, run))
      .finally(() => {
        this.pending--;
      });
    this.tail = settled;
    return settled;
  }

  private async runWithRetries(
    label: string,
    run: () => Promise<void>,
  ): Promise<void> {
    for (let attempt = 0; ; attempt++) {
      try {
        await run();
        return;
      } catch (e: unknown) {
        const message: string = e instanceof Error ? e.message : String(e);
        const delay: number | undefined = this.retryDelaysMs[attempt];
        if (delay === undefined) {
          this.opts.logger.error(
            `Failed to persist ${label} after ${attempt + 1} attempt(s); dropping the write: ${message}`,
          );
          return;
        }
        this.opts.logger.warn(
          `Failed to persist ${label} (attempt ${attempt + 1}): ${message}; retrying in ${delay}ms.`,
        );
        await sleep(delay);
      }
    }
  }
}

export default WorldPersistenceQueue;
