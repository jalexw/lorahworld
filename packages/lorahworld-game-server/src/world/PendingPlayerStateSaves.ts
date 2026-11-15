// PendingPlayerStateSaves.ts
//
// Tracks, per player, the save of the state they carried out of a world so
// their next join can wait for it. A leave is processed by the world's
// next tick and its snapshot posted back afterwards; a client that rejoins
// at once (a world swap is exactly a leave followed by a join) would
// otherwise load the row from before the save and come back with stale
// pockets — losing what they picked up, duplicating what they dropped.
//
// Pure bookkeeping over promises so the handle stays readable and this can
// be unit-tested without a worker.

export interface IPendingPlayerStateSavesOpts {
  /** How long a player's join waits for the world to report the save. */
  timeoutMs: number;
  /** Told when a wait gives up (the world never reported the player). */
  onTimeout?: (uid: string) => void;
}

interface IPendingSave {
  resolve: () => void;
  timer: ReturnType<typeof setTimeout>;
}

export class PendingPlayerStateSaves {
  private readonly opts: IPendingPlayerStateSavesOpts;
  private readonly pending: Map<string, IPendingSave> = new Map();
  private readonly promises: Map<string, Promise<void>> = new Map();

  public constructor(opts: IPendingPlayerStateSavesOpts) {
    this.opts = opts;
  }

  /** Players whose save is still awaited. */
  public get awaitedUids(): readonly string[] {
    return [...this.pending.keys()];
  }

  /**
   * A promise that settles once the player's state has been saved (or the
   * wait timed out, or the world went away). Calling it again for the same
   * player before it settles returns the same promise.
   */
  public expect(uid: string): Promise<void> {
    const existing: Promise<void> | undefined = this.promises.get(uid);
    if (existing) {
      return existing;
    }
    const promise = new Promise<void>((resolve): void => {
      const timer = setTimeout((): void => {
        if (this.pending.delete(uid)) {
          this.opts.onTimeout?.(uid);
          resolve();
        }
      }, this.opts.timeoutMs);
      this.pending.set(uid, { resolve, timer });
    }).finally((): void => {
      if (this.promises.get(uid) === promise) {
        this.promises.delete(uid);
      }
    });
    this.promises.set(uid, promise);
    return promise;
  }

  /**
   * The world reported the player's snapshot and its write is `saved`
   * (settling when written or dropped): the player's wait ends with it.
   * A report nobody waits for is fine — nothing to do.
   */
  public settle(uid: string, saved: Promise<void>): void {
    const entry: IPendingSave | undefined = this.pending.get(uid);
    if (!entry) {
      return;
    }
    this.pending.delete(uid);
    clearTimeout(entry.timer);
    // Settle either way: a write dropped after its retries is logged by the
    // queue and must not surface here as an unhandled rejection
    void saved.then(
      (): void => entry.resolve(),
      (): void => entry.resolve(),
    );
  }

  /** The world is gone: nobody will report the rest, so stop waiting. */
  public settleAll(): void {
    for (const [uid, entry] of [...this.pending]) {
      this.pending.delete(uid);
      clearTimeout(entry.timer);
      entry.resolve();
    }
  }
}

export default PendingPlayerStateSaves;
