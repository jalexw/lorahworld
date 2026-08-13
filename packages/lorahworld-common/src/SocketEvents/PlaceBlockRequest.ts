import type { z as zod } from "zod";
import { BLOCK_TYPES } from "@/Blocks/BlockType";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * Client → server request to place a voxel block into a lattice cell.
 * Discrete (one event per placement) like the combat actions, and stamped
 * with the authenticated uid by the server before it reaches the game loop.
 * The game state builder validates reach, cell occupancy, and that the cell
 * is not inside a player before mutating the world.
 */
export function createPlaceBlockRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("placeBlock"),
      uid: z.string().uuid(),
      /** Integer lattice cell to place into. */
      position: createBlockCellPositionSchema(z),
      block_type: z.enum(BLOCK_TYPES),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      position: true,
      block_type: true,
      timestamp: true,
    })
    .strict();
}

export type PlaceBlockRequest = zod.infer<
  ReturnType<typeof createPlaceBlockRequestSchema>
>;
