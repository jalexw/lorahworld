import type { ChunkCoordinates } from "@lorahworld/common/ChunkCoordinates";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";

export type TSaveChunkTerrainFn = (
  chunk: ChunkCoordinates,
  terrains: readonly TerrainDefinition[],
  blocks: readonly WorldBlockDefinition[],
) => Promise<void>;

/**
 * Persists freshly generated terrain chunks without blocking the game loop.
 *
 * The synchronous game tick enqueues chunks as they are generated; writes are
 * chained sequentially in the background. A failed write is logged and never
 * prevents later chunks from being saved (the world can always regenerate a
 * lost chunk deterministically from the seed).
 */
export class TerrainChunkPersister {
  private tail: Promise<void> = Promise.resolve();
  private pending: number = 0;

  public constructor(
    private readonly saveChunk: TSaveChunkTerrainFn,
    private readonly logger: ILogger,
  ) {}

  /** Number of chunk writes that have been enqueued but not yet settled */
  public get pendingWrites(): number {
    return this.pending;
  }

  public enqueue(
    chunk: ChunkCoordinates,
    terrains: readonly TerrainDefinition[],
    blocks: readonly WorldBlockDefinition[] = [],
  ): void {
    this.pending++;
    this.tail = this.tail
      .then(() => this.saveChunk(chunk, terrains, blocks))
      .catch((e: unknown) => {
        const message: string = e instanceof Error ? e.message : String(e);
        this.logger.error(
          `Failed to persist terrain for chunk '${chunk.chunk_id}': ${message}`,
        );
      })
      .finally(() => {
        this.pending--;
      });
  }

  /** Resolves once every write enqueued so far has settled */
  public async flush(): Promise<void> {
    await this.tail;
  }
}

export default TerrainChunkPersister;
