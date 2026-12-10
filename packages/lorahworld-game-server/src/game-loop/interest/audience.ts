// audience.ts

import type { TBroadcastAudience } from "../IGameTickStateBroadcaster";

/**
 * How to address a broadcast to `viewers` (distinct players of the world,
 * whose players are `users`): null when nobody is to hear it (send
 * nothing); undefined when everybody is — the world's own room, the same
 * sockets for less to carry; one player's uid; or the uids.
 */
export function audienceFor(
  viewers: readonly string[] | undefined,
  users: readonly string[],
): TBroadcastAudience | undefined | null {
  if (!viewers || viewers.length === 0) {
    return null;
  }
  if (viewers.length >= users.length) {
    return undefined;
  }
  return viewers.length === 1 ? viewers[0]! : viewers;
}
