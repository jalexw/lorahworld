import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * Client → server request to harvest the growing block in a lattice cell —
 * a ripe crop or a full bee hive (see `@/Farming`) — with whatever is held.
 * Within reach and only at the block's last stage: the harvest's drops pop
 * out of the cell (scaled by the player's botany skills), the block starts
 * over at its harvest's reset stage (broadcast as blockUpdated) and the
 * player earns botany experience. Stamped with the authenticated uid by the
 * server; ignored otherwise.
 */
export function createHarvestBlockRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("harvestBlock"),
      uid: z.string().uuid(),
      /** Integer lattice cell of the crop or hive to harvest. */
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

export type HarvestBlockRequest = zod.infer<
  ReturnType<typeof createHarvestBlockRequestSchema>
>;
