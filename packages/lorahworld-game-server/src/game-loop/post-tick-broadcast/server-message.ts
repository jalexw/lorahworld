// server-message.ts
//
// A line for the chat from the world itself (a dungeon's, the tutorial's,
// a quest's): to one player, or to the whole world.

import type { IBroadcastContext } from "./broadcast-context";

export function sendServerMessage(
  { broadcaster, timestamp }: Pick<IBroadcastContext, "broadcaster" | "timestamp">,
  message: string,
  to_uid?: string,
): void {
  broadcaster.serverMessage({ type: "serverMessage", server_timestamp: timestamp, message }, to_uid);
}
