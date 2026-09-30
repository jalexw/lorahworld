import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to till the ground in a lattice cell with the hoe
 * in the named hotbar slot: the cell (empty, or holding a decoration the
 * hoe clears) must rest on a level patch of grass or dirt terrain or on top
 * of a dirt block, within reach. Resolved into a TILLED_SOIL block
 * (broadcast as blockPlaced). Stamped with the authenticated uid by the
 * server; ignored when the rules of `@/Farming/tilling.ts` refuse it.
 */
export function createTillSoilRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("tillSoil"),
      uid: z.string().uuid(),
      /** Integer lattice cell to till (the cell resting on the ground). */
      position: createBlockCellPositionSchema(z),
      /** The equipped hotbar slot; its item must be a hoe (its use action tills). */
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

export type TillSoilRequest = zod.infer<
  ReturnType<typeof createTillSoilRequestSchema>
>;
