import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to throw items out of an inventory slot onto the
 * ground (the Q key drops one of the equipped item; the inventory menu can
 * drop a whole stack). `quantity` caps how many leave the stack — omitted
 * means the whole stack. The items fly out in the direction of `yaw` (same
 * convention as melee attacks) and become collectable again after a short
 * delay. Stamped with the authenticated uid by the server.
 */
export function createDropInventoryItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("dropInventoryItem"),
      uid: z.string().uuid(),
      slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1),
      quantity: z.number().int().positive().optional(),
      yaw: z.number(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      slot: true,
      yaw: true,
      timestamp: true,
    })
    .strict();
}

export type DropInventoryItemRequest = zod.infer<
  ReturnType<typeof createDropInventoryItemRequestSchema>
>;
