// broadcast-inventory-log.ts
//
// The inventory log names *what* changed; the current inventory, outfit,
// held item or dropped item is read out of the final state, once a tick
// (`dedupeInventoryLog`) — so a drop that appeared and was collected within
// the tick is only reported as removed.

import type { TInventoryLogEntry } from "@lorahworld/common/Inventory";
import type { IBroadcastContext } from "./broadcast-context";
import { dedupeInventoryLog } from "./dedupe-inventory-log";
import { dispatchByKind, type TKindHandlers } from "./dispatch-by-kind";
import {
  sendDroppedItemSnapshot,
  sendEquipmentSnapshot,
  sendHeldItemSnapshot,
  sendInventorySnapshot,
} from "./inventory-snapshots";

const INVENTORY_LOG_BROADCASTS: TKindHandlers<TInventoryLogEntry, IBroadcastContext> = {
  inventoryUpdated: (ctx, entry) => sendInventorySnapshot(ctx, entry.uid),
  equipmentUpdated: (ctx, entry) => sendEquipmentSnapshot(ctx, entry.uid, entry.to_uid),
  heldItemUpdated: (ctx, entry) => sendHeldItemSnapshot(ctx, entry.uid, entry.to_uid),
  droppedItemUpdated: (ctx, entry) => {
    const dropped = ctx.state.dropped_items[entry.dropped_item_id];
    if (dropped) {
      sendDroppedItemSnapshot(ctx, dropped);
    }
  },
  droppedItemRemoved: ({ broadcaster, world_id, server_tick }, entry) =>
    broadcaster.droppedItemRemoved({
      type: "droppedItemRemoved",
      world: world_id,
      dropped_item_id: entry.dropped_item_id,
      position: entry.position,
      reason: entry.reason,
      ...(entry.picked_up_by_uid !== undefined ? { picked_up_by_uid: entry.picked_up_by_uid } : {}),
      server_tick,
    }),
};

export function broadcastInventoryLog(
  ctx: IBroadcastContext,
  entries: readonly TInventoryLogEntry[],
): void {
  dispatchByKind(INVENTORY_LOG_BROADCASTS, ctx, dedupeInventoryLog(entries));
}
