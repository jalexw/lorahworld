import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createInventorySlotsSchema } from "@/Inventory/InventoryItemSchema";

/**
 * A snapshot of a player's whole inventory, sent to that player alone (their
 * per-player room) whenever any of their slots change: on joining a world
 * (empty), after picking a drop up, placing a block, reorganizing slots, or
 * throwing something away. The client mirrors it as-is — the inventory is
 * server-authoritative, so there is nothing to merge.
 */
export function createAnnounceInventoryUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("inventoryUpdated"),
      world: createWorldIdSchema(z),
      uid: z.string().uuid(),
      slots: createInventorySlotsSchema(z),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      uid: true,
      slots: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceInventoryUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceInventoryUpdatedEventSchema>
>;
