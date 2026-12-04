// inventory-snapshots.ts
//
// Snapshots read out of the final state: a player's inventory (to them
// alone), what a player wears or holds and a dropped item (to the world,
// or to one joiner being caught up — `to_uid`). Nothing is sent for a
// player who left this tick.

import type { ServerDroppedItemState } from "@lorahworld/common/Inventory";
import type { IBroadcastContext } from "./broadcast-context";

type TSnapshotContext = Pick<IBroadcastContext, "broadcaster" | "state" | "world_id" | "server_tick">;

export function sendInventorySnapshot(ctx: TSnapshotContext, uid: string): void {
  const inventory = ctx.state.player_inventories[uid];
  if (!inventory) {
    return;
  }
  ctx.broadcaster.inventoryUpdated(
    { type: "inventoryUpdated", world: ctx.world_id, uid, slots: inventory.slots, server_tick: ctx.server_tick },
    uid,
  );
}

export function sendEquipmentSnapshot(ctx: TSnapshotContext, uid: string, to_uid?: string): void {
  const equipment = ctx.state.player_equipment[uid];
  if (!equipment) {
    return;
  }
  ctx.broadcaster.playerEquipmentUpdated(
    { type: "playerEquipmentUpdated", world: ctx.world_id, uid, equipment, server_tick: ctx.server_tick },
    to_uid,
  );
}

export function sendHeldItemSnapshot(ctx: TSnapshotContext, uid: string, to_uid?: string): void {
  const held = ctx.state.player_held_items?.[uid];
  if (!held) {
    return;
  }
  ctx.broadcaster.playerHeldItemUpdated(
    {
      type: "playerHeldItemUpdated",
      world: ctx.world_id,
      uid,
      item_type_id: held.item_type_id,
      server_tick: ctx.server_tick,
    },
    to_uid,
  );
}

export function sendDroppedItemSnapshot(
  ctx: Pick<IBroadcastContext, "broadcaster" | "world_id" | "server_tick" | "timestamp">,
  dropped: ServerDroppedItemState,
  to_uid?: string,
): void {
  ctx.broadcaster.droppedItemUpdated(
    {
      type: "droppedItemUpdated",
      world: ctx.world_id,
      dropped_item: dropped,
      server_tick: ctx.server_tick,
      server_timestamp: ctx.timestamp,
    },
    to_uid,
  );
}
