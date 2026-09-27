import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to wear the item in one of the player's own
 * inventory slots (right click with clothing equipped in the hotbar, or the
 * inventory menu's equipment panel). The slot must hold a wearable (an item
 * type with a `wearable` definition); it moves into that wearable's
 * equipment slot and whatever was worn there takes its inventory slot.
 * Ignored for empty slots and anything that cannot be worn. Stamped with
 * the authenticated uid by the server.
 */
export function createEquipItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("equipItem"),
      uid: z.string().uuid(),
      inventory_slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      inventory_slot: true,
      timestamp: true,
    })
    .strict();
}

export type EquipItemRequest = zod.infer<
  ReturnType<typeof createEquipItemRequestSchema>
>;
