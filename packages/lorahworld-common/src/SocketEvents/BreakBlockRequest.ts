import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * Client → server request to break (remove) the voxel block in a lattice
 * cell. Stamped with the authenticated uid by the server; the game state
 * builder validates reach and that the cell actually holds a block.
 * Generated blocks (tree trunks, canopies) are breakable exactly like
 * player-placed ones.
 */
export function createBreakBlockRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("breakBlock"),
      uid: z.string().uuid(),
      /** Integer lattice cell to clear. */
      position: createBlockCellPositionSchema(z),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      position: true,
      timestamp: true,
    })
    .strict();
}

export type BreakBlockRequest = zod.infer<
  ReturnType<typeof createBreakBlockRequestSchema>
>;
