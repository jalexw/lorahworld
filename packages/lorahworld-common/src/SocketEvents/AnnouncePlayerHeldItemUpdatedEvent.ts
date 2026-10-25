import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { itemTypeIds } from "@/Inventory/ItemTypeId";

/**
 * What one player holds in their hand (null for an empty hand), broadcast
 * to the whole world whenever it changes — a new hotbar slot selected, or
 * the held stack used up, dropped or replaced — so every client draws the
 * item in that character's hand (and a torch's light round them). A player
 * who joins is also sent one per player already in the world holding
 * something, to their own room. Clients mirror it as-is.
 */
export function createAnnouncePlayerHeldItemUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerHeldItemUpdated"),
      world: createWorldIdSchema(z),
      uid: z.string().uuid(),
      item_type_id: z.enum(itemTypeIds).nullable(),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      uid: true,
      item_type_id: true,
      server_tick: true,
    })
    .strict();
}

export type AnnouncePlayerHeldItemUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerHeldItemUpdatedEventSchema>
>;
