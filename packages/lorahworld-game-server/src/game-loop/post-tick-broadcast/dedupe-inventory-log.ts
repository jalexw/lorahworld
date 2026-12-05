// dedupe-inventory-log.ts

import type { TInventoryLogEntry } from "@lorahworld/common/Inventory";
import { audienceKey, markFirst } from "./once-per-tick";

/**
 * What snapshot an entry asks for, or null for an entry that is its own
 * news (a dropped item gone).
 */
function snapshotKey(entry: TInventoryLogEntry): string | null {
  switch (entry.kind) {
    case "inventoryUpdated":
      return `inventory\n${entry.uid}`;
    // One per (wearer, audience): the world hears about a wearer once, and
    // a joiner is caught up on each wearer once
    case "equipmentUpdated":
      return `equipment\n${audienceKey(entry.uid, entry.to_uid)}`;
    // Likewise one per (holder, audience)
    case "heldItemUpdated":
      return `held\n${audienceKey(entry.uid, entry.to_uid)}`;
    case "droppedItemUpdated":
      return `dropped\n${entry.dropped_item_id}`;
    case "droppedItemRemoved":
      return null;
  }
}

/**
 * The tick's inventory log with each snapshot asked for only the first
 * time, in order. The snapshots are read out of the final state, so
 * however many times one inventory changed its owner gets one; every
 * removal is kept.
 */
export function dedupeInventoryLog(entries: readonly TInventoryLogEntry[]): TInventoryLogEntry[] {
  const sent = new Set<string>();
  return entries.filter((entry) => {
    const key = snapshotKey(entry);
    return key === null || markFirst(sent, key);
  });
}
