// BroadcastInterest.ts
//
// What a world's broadcast remembers from one tick to the next so that each
// player is sent only what is in range of them (see compute-interest.ts):
// who was in range of whom, how far each player's range reaches, and the
// player states last sent. The game loop keeps one for its world's life; a
// lone tick (the suites) makes a fresh one, which sees everything in range
// as just arrived and so sends every player's state.

import type { IInterestUpdate, IViewerInterest, TInterestState } from "./compute-interest";
import { computeInterest } from "./compute-interest";

export interface IAdvanceInterestOpts {
  state: TInterestState;
  chunk_size: number;
  /** The range every player has at least: the square of chunks the server pushes them. */
  base_range: number;
  /** How far a player's client streams terrain, as its queries showed it, if they have queried. */
  reportedRange: (uid: string) => number | undefined;
}

export class BroadcastInterest {
  private views: ReadonlyMap<string, IViewerInterest> = new Map();
  /**
   * The farthest each player's range has reached while in this world: a
   * client lowering its render distance asks for nothing, so its range only
   * ever grows — more than the client draws is harmless, less would hide
   * what stands on terrain it has.
   */
  private readonly ranges = new Map<string, number>();
  /** Each player's state as last sent (without its tick). */
  private readonly sentStates = new Map<string, string>();

  /** Work out who is in range of whom after this tick, and remember it for the next. */
  public advance({ state, chunk_size, base_range, reportedRange }: IAdvanceInterestOpts): IInterestUpdate {
    const users: ReadonlySet<string> = new Set(state.users);
    for (const uid of [...this.ranges.keys()]) {
      if (!users.has(uid)) {
        this.ranges.delete(uid);
      }
    }
    for (const uid of [...this.sentStates.keys()]) {
      if (!users.has(uid)) {
        this.sentStates.delete(uid);
      }
    }
    const rangeOf = (uid: string): number => {
      const range: number = Math.max(base_range, reportedRange(uid) ?? 0, this.ranges.get(uid) ?? 0);
      this.ranges.set(uid, range);
      return range;
    };
    const update: IInterestUpdate = computeInterest({ state, previous: this.views, rangeOf, chunk_size });
    this.views = update.views;
    return update;
  }

  /**
   * Whether a player's state (`fingerprint`, anything that identifies its
   * content) differs from the one last sent — remembering it as sent.
   */
  public stateChanged(uid: string, fingerprint: string): boolean {
    const changed: boolean = this.sentStates.get(uid) !== fingerprint;
    this.sentStates.set(uid, fingerprint);
    return changed;
  }
}

export default BroadcastInterest;
