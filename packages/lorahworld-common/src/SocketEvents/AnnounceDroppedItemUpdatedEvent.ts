import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createServerDroppedItemStateSchema } from "@/Inventory/DroppedItem";

/**
 * A dropped item appeared, moved, or changed size (part of it was picked
 * up). Sent while the drop is in motion and once more when it comes to
 * rest; clients upsert it and dead-reckon from position + velocity between
 * snapshots. Also sent per existing drop to a player joining the world.
 */
export function createAnnounceDroppedItemUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("droppedItemUpdated"),
      world: createWorldIdSchema(z),
      dropped_item: createServerDroppedItemStateSchema(z),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      dropped_item: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceDroppedItemUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceDroppedItemUpdatedEventSchema>
>;
