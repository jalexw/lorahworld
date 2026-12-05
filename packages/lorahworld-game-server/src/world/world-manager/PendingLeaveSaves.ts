// PendingLeaveSaves.ts
//
// uid => the save of the state that player carried out of the world they
// just left. Their next join waits on it, so a quick rejoin (a world swap)
// never loads the row from before the save. (The world's own side — waiting
// for the worker to report the player — is world/PendingPlayerStateSaves.ts.)

export class PendingLeaveSaves {
  private readonly saves: Map<string, Promise<void>> = new Map();

  /** Remember the save of what `uid` carried out, until it settles. */
  public track(uid: string, saved: Promise<void>): void {
    this.saves.set(uid, saved);
    void saved.finally((): void => {
      if (this.saves.get(uid) === saved) {
        this.saves.delete(uid);
      }
    });
  }

  /** The save a join of `uid` must wait for, if one is still being written. */
  public pending(uid: string): Promise<void> | undefined {
    return this.saves.get(uid);
  }

  /** Every save has settled with its world (the server shut its worlds). */
  public clear(): void {
    this.saves.clear();
  }
}

export default PendingLeaveSaves;
