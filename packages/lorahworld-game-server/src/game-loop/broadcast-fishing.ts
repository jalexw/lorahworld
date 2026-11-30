// broadcast-fishing.ts
//
// The fishing lines' part of the post-tick broadcast: each line cast,
// biting, getting away, reeled in (with the catch), snapped or dropped
// this tick, to the angler's whole world (`fishingLineUpdated`) — and to a
// player arriving, every line already out (`snapshot`).

import type {
  ILorahworldServerGameState,
  TFishingLogEntry,
} from "@lorahworld/common/GameState";
import { snapshotFishingLine } from "@lorahworld/common/Fishing";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

export interface IFishingBroadcastOpts {
  broadcaster: IGameTickStateBroadcaster;
  /** Who is in the world after the tick (a line of someone who left is not told). */
  users: readonly string[];
  world_id: string;
  server_tick: number;
}

/** Announce the tick's line changes to the world. */
export function broadcastFishingLog(
  opts: IFishingBroadcastOpts,
  entries: readonly TFishingLogEntry[],
): void {
  for (const entry of entries) {
    if (!opts.users.includes(entry.uid)) {
      continue; // left this tick (everyone drops their line with them)
    }
    opts.broadcaster.fishingLineUpdated({
      type: "fishingLineUpdated",
      world: opts.world_id,
      uid: entry.uid,
      line: entry.line,
      reason: entry.reason,
      ...(entry.catch ? { catch: entry.catch } : {}),
      server_tick: opts.server_tick,
    });
  }
}

/** Tell a player arriving in the world of every line already out. */
export function greetFishingArrival(
  opts: IFishingBroadcastOpts,
  state: Pick<ILorahworldServerGameState, "fishing_lines">,
  to_uid: string,
): void {
  for (const [uid, line] of Object.entries(state.fishing_lines ?? {})) {
    if (uid === to_uid || !opts.users.includes(uid)) {
      continue;
    }
    opts.broadcaster.fishingLineUpdated(
      {
        type: "fishingLineUpdated",
        world: opts.world_id,
        uid,
        line: snapshotFishingLine(line),
        reason: "snapshot",
        server_tick: opts.server_tick,
      },
      to_uid,
    );
  }
}
