import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import { equipmentSlotIds } from "@/Equipment/EquipmentSlotId";

/**
 * Client → server request to take off what the player wears in one
 * equipment slot, into their inventory: into `to_slot` when given (and
 * empty), otherwise the first free slot. Ignored when nothing is worn there
 * or the inventory has no room — the item stays on rather than being lost.
 * Stamped with the authenticated uid by the server.
 */
export function createUnequipItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("unequipItem"),
      uid: z.string().uuid(),
      equipment_slot: z.enum(equipmentSlotIds),
      to_slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1).optional(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      equipment_slot: true,
      timestamp: true,
    })
    .strict();
}

export type UnequipItemRequest = zod.infer<
  ReturnType<typeof createUnequipItemRequestSchema>
>;
