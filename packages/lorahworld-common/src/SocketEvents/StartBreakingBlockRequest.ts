import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { HOTBAR_SLOT_COUNT } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to start breaking (mining) the voxel block in a
 * lattice cell. Breaking takes time: the block's hardness, shortened by the
 * mining speed of the item in the named hotbar slot, is how long the player
 * must keep at it before the server removes the block (broadcast as
 * blockBroken); a block with zero hardness breaks the same tick. Sending a
 * new start replaces the player's current break (progress is forfeited);
 * `stopBreakingBlock` abandons it. Stamped with the authenticated uid by
 * the server; the game state builder validates reach and that the cell
 * actually holds a block, and keeps checking both every tick.
 */
export function createStartBreakingBlockRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("startBreakingBlock"),
      uid: z.string().uuid(),
      /** Integer lattice cell to break. */
      position: createBlockCellPositionSchema(z),
      /** The equipped hotbar slot; its item (or a bare hand) sets the speed. */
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

export type StartBreakingBlockRequest = zod.infer<
  ReturnType<typeof createStartBreakingBlockRequestSchema>
>;
