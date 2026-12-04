// once-per-tick.ts
//
// Snapshots (an inventory, what a player wears or holds, a dropped item, a
// player's skills) go out once a tick, read from the final state, however
// many times they changed: these mark what has already gone out.

/** Mark `key` as sent: true the first time, false every time after. */
export function markFirst(sent: Set<string>, key: string): boolean {
  if (sent.has(key)) {
    return false;
  }
  sent.add(key);
  return true;
}

/**
 * The key of a snapshot of `uid`'s for one audience: the whole world (no
 * `to_uid`), or a single player being caught up.
 */
export function audienceKey(uid: string, to_uid?: string): string {
  return `${uid}\n${to_uid ?? ""}`;
}
