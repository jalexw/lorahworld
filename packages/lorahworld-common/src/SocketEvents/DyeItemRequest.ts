import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import { equipmentSlotIds } from "@/Equipment/EquipmentSlotId";

/**
 * Client → server request to lay a dye on a garment (the inventory menu:
 * pick up a dye, then click — or drop it on — a garment that takes a dye):
 * one dye from `dye_slot` colours the target, a stack in the player's own
 * inventory or a piece they wear (see `@/Dyes`). The owner hears
 * `inventoryUpdated`, and the world `playerEquipmentUpdated` when a worn
 * piece changed colour. Stamped with the authenticated uid by the server;
 * ignored when the slot holds no dye, the target takes no dye or is that
 * colour already.
 */
export function createDyeItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("dyeItem"),
      uid: z.string().uuid(),
      dye_slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1),
      target: z.discriminatedUnion("kind", [
        z
          .object({
            kind: z.literal("inventory"),
            slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1),
          })
          .strict(),
        z.object({ kind: z.literal("equipment"), slot: z.enum(equipmentSlotIds) }).strict(),
      ]),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, dye_slot: true, target: true, timestamp: true })
    .strict();
}

export type DyeItemRequest = zod.infer<ReturnType<typeof createDyeItemRequestSchema>>;
