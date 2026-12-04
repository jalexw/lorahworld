// broadcast-emotes.ts
//
// The emotes' part of the post-tick broadcast: each emote a player acted
// out this tick and the way they faced, to their whole world
// (`playerEmoted`) — the performer included, whose own client plays it from
// the announcement like everyone else's.

import type { TEmoteLogEntry } from "@lorahworld/common/GameState";
import type { IBroadcastContext } from "./broadcast-context";

export type IEmoteBroadcastOpts = Pick<IBroadcastContext, "broadcaster" | "users" | "world_id" | "server_tick">;

/** Announce the tick's emotes. */
export function broadcastEmoteLog(
  opts: IEmoteBroadcastOpts,
  entries: readonly TEmoteLogEntry[],
): void {
  for (const entry of entries) {
    if (!opts.users.includes(entry.uid)) {
      continue; // left this tick
    }
    opts.broadcaster.playerEmoted({
      type: "playerEmoted",
      world: opts.world_id,
      uid: entry.uid,
      emote_id: entry.emote_id,
      facing_yaw: entry.facing_yaw,
      server_tick: opts.server_tick,
    });
  }
}
