import type { z as zod } from "zod";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to cast a fishing line (a right click with a
 * fishing rod at open water): the rod in the named hotbar slot casts its
 * float at the aimed point on the water's surface (`target`; only its x
 * and z count — the float lands on the surface there). Stamped with the
 * authenticated uid by the server; ignored for the dead, a spectator, a
 * swimmer, anything but a rod in the slot, and a target that is not open
 * water deep enough within reach with nothing in the way (see
 * `@/Fishing`'s `checkFishingCast`). A line already out is replaced.
 */
export function createCastFishingLineRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("castFishingLine"),
      uid: z.string().uuid(),
      inventory_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      target: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, inventory_slot: true, target: true, timestamp: true })
    .strict();
}

export type CastFishingLineRequest = zod.infer<ReturnType<typeof createCastFishingLineRequestSchema>>;
