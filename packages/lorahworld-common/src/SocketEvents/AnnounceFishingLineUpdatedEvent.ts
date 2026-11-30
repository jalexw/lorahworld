import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { itemTypeIds } from "@/Inventory/ItemTypeId";
import { fishingCatchIds } from "@/Fishing/FishingCatchId";
import {
  createFishingLineSnapshotSchema,
  fishingLineUpdateReasons,
} from "@/Fishing/FishingLineState";

/**
 * A player's fishing line changed, to everyone in their world: cast (the
 * float flying from the rod to `line.float_position`, landing at
 * `line.lands_tick`), a fish biting (`line.biting`) or getting away, the
 * line reeled in — with what was caught (`catch`) — snapped or dropped
 * (`line` null). A joiner is told every line already out (`snapshot`).
 */
export function createAnnounceFishingLineUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("fishingLineUpdated"),
      world: createWorldIdSchema(z),
      uid: z.string().uuid(),
      line: createFishingLineSnapshotSchema(z).nullable(),
      reason: z.enum(fishingLineUpdateReasons),
      catch: z
        .object({
          catch_id: z.enum(fishingCatchIds),
          item_type_id: z.enum(itemTypeIds),
          quantity: z.number().int().positive(),
        })
        .strict()
        .optional(),
      server_tick: z.number().nonnegative().int(),
    })
    .required({ type: true, world: true, uid: true, line: true, reason: true, server_tick: true })
    .strict();
}

export type AnnounceFishingLineUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceFishingLineUpdatedEventSchema>
>;
