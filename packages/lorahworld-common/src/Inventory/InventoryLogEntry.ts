/**
 * Inventory and dropped-item happenings recorded by the game state builder
 * during a tick. Like the combat log they are drained by the tick pipeline
 * and turned into broadcast events by the post-tick broadcast, which reads
 * the *current* inventory / dropped item out of the final state (so many
 * changes to one inventory in a tick collapse into one event) and stamps the
 * world id, tick and timestamp.
 */
export type TInventoryLogEntry =
  | {
      /** A player's inventory slots changed; the owner is sent a snapshot. */
      kind: "inventoryUpdated";
      uid: string;
    }
  | {
      /** A dropped item appeared or moved; everyone is sent its state. */
      kind: "droppedItemUpdated";
      dropped_item_id: string;
    }
  | {
      kind: "droppedItemRemoved";
      dropped_item_id: string;
      position: [number, number, number];
      reason: "picked_up" | "expired";
      /** Who collected it (for `picked_up`). */
      picked_up_by_uid?: string;
    };
