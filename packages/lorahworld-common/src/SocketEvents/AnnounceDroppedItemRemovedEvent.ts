import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";

/**
 * A dropped item left the world: a player collected it (`picked_up`, naming
 * who) or it lay around long enough to vanish (`expired`).
 */
export function createAnnounceDroppedItemRemovedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("droppedItemRemoved"),
      world: createWorldIdSchema(z),
      dropped_item_id: z.string().uuid(),
      position: z.tuple([z.number(), z.number(), z.number()]),
      reason: z.enum(["picked_up", "expired"]),
      picked_up_by_uid: z.string().uuid().optional(),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      dropped_item_id: true,
      position: true,
      reason: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceDroppedItemRemovedEvent = zod.infer<
  ReturnType<typeof createAnnounceDroppedItemRemovedEventSchema>
>;
