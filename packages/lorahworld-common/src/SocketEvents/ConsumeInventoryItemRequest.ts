import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to eat or drink one item out of an inventory
 * slot (right click with food or a potion equipped). The slot must hold an
 * item whose use action is `consume` (food: one leaves the stack and its
 * healing effect starts on the player) or `drink` (a potion: its status
 * effects are laid and its health and mana restored — see `@/Potions`).
 * Ignored for dead players, for slots holding anything else, and when it
 * would do nothing — food or a healing potion at full health, a mana
 * potion at full mana — so nothing is wasted. Stamped with the
 * authenticated uid by the server.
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
