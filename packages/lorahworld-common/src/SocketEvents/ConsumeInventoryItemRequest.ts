import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to eat one item out of an inventory slot (right
 * click with food equipped). The slot must hold an item whose use action is
 * `consume`; one leaves the stack and its healing effect starts on the
 * player. Ignored for dead players, for slots holding anything else, and
 * when the player is already at full health (so a berry is never wasted).
 * Stamped with the authenticated uid by the server.
 */
export function createConsumeInventoryItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("consumeInventoryItem"),
      uid: z.string().uuid(),
      slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      slot: true,
      timestamp: true,
    })
    .strict();
}

export type ConsumeInventoryItemRequest = zod.infer<
  ReturnType<typeof createConsumeInventoryItemRequestSchema>
>;
