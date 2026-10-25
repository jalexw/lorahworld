import type { z as zod } from "zod";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

/**
 * Client → server: which hotbar slot the player now holds in their hand
 * (the hotbar keys, a click on the hotbar, the touch hotbar), sent whenever
 * it changes and again on joining a world. The server reads the item out of
 * that slot of its own inventory — so the claim can only ever be an item the
 * player really has — and announces what they hold to the whole world
 * (`playerHeldItemUpdated`), so everyone sees the sword, the staff or the
 * burning torch in their hand. Stamped with the authenticated uid by the
 * server.
 */
export function createSelectHeldItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("selectHeldItem"),
      uid: z.string().uuid(),
      hotbar_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      hotbar_slot: true,
      timestamp: true,
    })
    .strict();
}

export type SelectHeldItemRequest = zod.infer<
  ReturnType<typeof createSelectHeldItemRequestSchema>
>;
