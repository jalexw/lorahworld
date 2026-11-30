import type { z as zod } from "zod";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to shear a woolly animal (a right click with
 * shears on a sheep): the shears in the named hotbar slot clip its fleece,
 * whose wool pops out beside it, and it stays shorn until the fleece grows
 * back (see `@/Combat/mob-fleece`). Stamped with the authenticated uid by
 * the server; ignored for the dead, a spectator, anything but shears in
 * the slot, a mob with no fleece or already shorn, and one out of reach
 * (`SHEARING_REACH`).
 */
export function createShearMobRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("shearMob"),
      uid: z.string().uuid(),
      mob_id: z.string().uuid(),
      inventory_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, mob_id: true, inventory_slot: true, timestamp: true })
    .strict();
}

export type ShearMobRequest = zod.infer<ReturnType<typeof createShearMobRequestSchema>>;
