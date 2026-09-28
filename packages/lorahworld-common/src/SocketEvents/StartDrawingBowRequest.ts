import type { z as zod } from "zod";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * Client → server request to start drawing the bow in one of the player's
 * inventory slots (left mousedown with a bow equipped). The server records
 * the tick the draw began on; the matching `releaseBow` measures how far
 * the string came back from it. Ignored for dead players, a slot that
 * holds no bow, and an archer with no arrows for it. A draw already in
 * progress is kept (the earlier start stands). Stamped with the
 * authenticated uid by the server.
 */
export function createStartDrawingBowRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("startDrawingBow"),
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

export type StartDrawingBowRequest = zod.infer<
  ReturnType<typeof createStartDrawingBowRequestSchema>
>;
