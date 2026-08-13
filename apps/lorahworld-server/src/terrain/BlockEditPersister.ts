import type { TBlockEditLogEntry } from "@lorahworld/common/Blocks";
import type { ILogger } from "@lorahworld/common/ILogger";

export type TPersistBlockEditFn = (edit: TBlockEditLogEntry) => Promise<void>;

/**
 * Persists player block edits (placements and breaks) without blocking the
 * game loop, in the order they were applied. Same serial background-write
 * pattern as TerrainChunkPersister: a failed write is logged and never
 * blocks later edits — the in-memory world remains authoritative until the
 * next boot.
 */
export class BlockEditPersister {
  private tail: Promise<void> = Promise.resolve();
  private pending: number = 0;

  public constructor(
    private readonly persistEdit: TPersistBlockEditFn,
    private readonly logger: ILogger,
  ) {}

  /** Number of edit writes that have been enqueued but not yet settled */
  public get pendingWrites(): number {
    return this.pending;
  }

  public enqueue(edits: readonly TBlockEditLogEntry[]): void {
    for (const edit of edits) {
      this.pending++;
      this.tail = this.tail
        .then(() => this.persistEdit(edit))
        .catch((e: unknown) => {
          const message: string = e instanceof Error ? e.message : String(e);
          const where =
            edit.kind === "blockPlaced" ? edit.block.position : edit.position;
          this.logger.error(
            `Failed to persist block ${edit.kind === "blockPlaced" ? "placement" : "break"} at (${where.join(",")}): ${message}`,
          );
        })
        .finally(() => {
          this.pending--;
        });
    }
  }

  /** Resolves once every write enqueued so far has settled */
  public async flush(): Promise<void> {
    await this.tail;
  }
}

export default BlockEditPersister;
