// player-state-autosave.ts
//
// A world's side of the periodic autosave. A player's state is otherwise
// only written when they leave the world (or the world stops with them in
// it), so a server that dies without stopping its worlds — a crash, a
// killed process — would lose everything its players gathered since they
// joined. The host asks each running world to autosave every so often
// (`WorldManager.autosaveNow`, on the timer of player-autosave-timer.ts);
// the world answers at the end of its next tick with the snapshots of the
// players whose state changed since it last saved them, so a player
// standing idle costs no write.
//
// Pure bookkeeping: it is handed the end-of-tick state and remembers, per
// player, what it last saved.

import {
  snapshotAllPlayerStates,
  type ILorahworldServerGameState,
  type IPlayerStateSnapshot,
} from "@lorahworld/common/GameState";

/** What a snapshot is compared by: the character and everything it carries. */
function fingerprint(snapshot: IPlayerStateSnapshot): string {
  return `${snapshot.character_id}\n${JSON.stringify(snapshot.state)}`;
}

export class PlayerStateAutosave {
  private requested: boolean = false;
  // uid => the fingerprint of the state last saved for them
  private readonly lastSaved: Map<string, string> = new Map();

  /** Whether an autosave has been asked for and not taken yet. */
  public get isRequested(): boolean {
    return this.requested;
  }

  /** Ask for an autosave at the end of the next tick. */
  public request(): void {
    this.requested = true;
  }

  /**
   * At the end of a tick: when an autosave was asked for, the snapshots of
   * every player in the world whose state changed since they were last
   * saved (remembered as saved now), else null. Players no longer in the
   * world are forgotten.
   */
  public takeDue(state: ILorahworldServerGameState): IPlayerStateSnapshot[] | null {
    if (!this.requested) {
      return null;
    }
    this.requested = false;
    return this.collectChanged(state);
  }

  /**
   * The snapshots of the players whose state changed since they were last
   * saved, remembering them as saved.
   */
  public collectChanged(state: ILorahworldServerGameState): IPlayerStateSnapshot[] {
    const present: Set<string> = new Set();
    const changed: IPlayerStateSnapshot[] = [];
    for (const snapshot of snapshotAllPlayerStates(state)) {
      present.add(snapshot.uid);
      const saved: string = fingerprint(snapshot);
      if (this.lastSaved.get(snapshot.uid) === saved) {
        continue;
      }
      this.lastSaved.set(snapshot.uid, saved);
      changed.push(snapshot);
    }
    for (const uid of [...this.lastSaved.keys()]) {
      if (!present.has(uid)) {
        this.lastSaved.delete(uid);
      }
    }
    return changed;
  }

  /**
   * Players whose state was just saved another way (they left the world):
   * if they come back, their first autosave writes whatever they carry.
   */
  public forget(uids: Iterable<string>): void {
    for (const uid of uids) {
      this.lastSaved.delete(uid);
    }
  }
}

export default PlayerStateAutosave;
