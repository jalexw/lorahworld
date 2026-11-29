// broadcast-spawn-points.ts
//
// The spawn points' part of the post-tick broadcast: each change to a
// player's spawn point in this world this tick — a bed made theirs, one
// found gone on waking, theirs on arriving — to that player alone
// (`spawnPointUpdated`).

import type { TSpawnPointLogEntry } from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";

export interface ISpawnPointBroadcastOpts {
  broadcaster: IGameTickStateBroadcaster;
  /** Who is in the world after the tick (nobody who left is told). */
  users: readonly string[];
  world_id: string;
  server_tick: number;
}

/** Tell each player of their spawn point's changes this tick. */
export function broadcastSpawnPointLog(
  opts: ISpawnPointBroadcastOpts,
  entries: readonly TSpawnPointLogEntry[],
): void {
  for (const entry of entries) {
    if (!opts.users.includes(entry.uid)) {
      continue;
    }
    opts.broadcaster.spawnPointUpdated(
      {
        type: "spawnPointUpdated",
        world: opts.world_id,
        position: entry.position ? [entry.position[0], entry.position[1], entry.position[2]] : null,
        reason: entry.reason,
        server_tick: opts.server_tick,
      },
      entry.uid,
    );
  }
}
