import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to reorder the player's own inventory from the
 * inventory menu: move the stack in `from_slot` to `to_slot` (merging onto
 * a stack of the same type, swapping with anything else). Slot indices
 * cover the whole inventory — the hotbar is the first slots — so hotbar and
 * backpack are organized with the same request. Stamped with the
 * authenticated uid by the server.
 */
export function createMoveInventoryItemRequestSchema(z: typeof zod) {
  const slotIndexSchema = z.number().int().min(0).max(INVENTORY_CAPACITY - 1);
  return z
    .object({
      type: z.literal("moveInventoryItem"),
      uid: z.string().uuid(),
      from_slot: slotIndexSchema,
      to_slot: slotIndexSchema,
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      from_slot: true,
      to_slot: true,
      timestamp: true,
    })
    .strict();
}

export type MoveInventoryItemRequest = zod.infer<
  ReturnType<typeof createMoveInventoryItemRequestSchema>
>;
