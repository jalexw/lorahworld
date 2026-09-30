import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to sow one of the seeds in the named hotbar slot
 * on the tilled soil in a lattice cell, within reach: the soil becomes the
 * seeds' crop at its first growth stage (broadcast as blockPlaced) and one
 * seed leaves the stack. Stamped with the authenticated uid by the server;
 * ignored unless the cell holds the soil the crop is sown on.
 */
export function createPlantSeedRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("plantSeed"),
      uid: z.string().uuid(),
      /** Integer lattice cell holding the tilled soil to sow. */
      position: createBlockCellPositionSchema(z),
      /** The equipped hotbar slot; its item must be seeds (its use action plants a crop). */
      inventory_slot: z.number().int().min(0).max(HOTBAR_SLOT_COUNT - 1),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      position: true,
      inventory_slot: true,
      timestamp: true,
    })
    .strict();
}

export type PlantSeedRequest = zod.infer<
  ReturnType<typeof createPlantSeedRequestSchema>
>;
