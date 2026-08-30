import type { z as zod } from "zod";
import { BLOCK_TYPES } from "@/Blocks/BlockType";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { createWorldIdSchema } from "@/WorldDefinition";

/**
 * Client → server request to place a voxel block into a lattice cell.
 * Discrete (one event per placement) like the combat actions, and stamped
 * with the authenticated uid by the server before it reaches the game loop.
 * The game state builder validates reach, cell occupancy, and that the cell
 * is not inside a player before mutating the world.
 *
 * A PORTAL placement must name the world the portal leads to; the socket
 * layer additionally verifies that world exists (and is not the world the
 * portal is placed in) before the request reaches the game loop, so a
 * placed portal always points somewhere real at placement time.
 */
export function createPlaceBlockRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("placeBlock"),
      uid: z.string().uuid(),
      /** Integer lattice cell to place into. */
      position: createBlockCellPositionSchema(z),
      block_type: z.enum(BLOCK_TYPES),
      portal_destination: createWorldIdSchema(z)
        .optional()
        .describe(
          "World the placed portal leads to. Required for PORTAL placements, refused for every other block type.",
        ),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      position: true,
      block_type: true,
      timestamp: true,
    })
    .strict()
    .superRefine((request, ctx): void => {
      if (request.block_type === "PORTAL") {
        if (request.portal_destination === undefined) {
          ctx.addIssue({
            code: "custom",
            path: ["portal_destination"],
            message: "A PORTAL placement must name its destination world.",
          });
        }
      } else if (request.portal_destination !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["portal_destination"],
          message: "Only PORTAL placements may name a destination world.",
        });
      }
    });
}

export type PlaceBlockRequest = zod.infer<
  ReturnType<typeof createPlaceBlockRequestSchema>
>;
