import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * What a chest transfer does: `take` a chest slot's stack into the
 * inventory, `store` an inventory slot's stack in the chest, or `take_all`
 * (everything that fits, slot by slot).
 */
export const CHEST_TRANSFER_ACTIONS = ["take", "store", "take_all"] as const;

export type ChestTransferAction = (typeof CHEST_TRANSFER_ACTIONS)[number];

/**
 * Client → server request to move items between a chest (any container
 * block) and the player's own inventory — what clicking in the chest
 * dialog does. `slot` names the chest slot to take from, or the inventory
 * slot to store; `take_all` names none. Within reach of the chest only, and
 * only as much as fits: the rest stays where it was. The chest's new
 * contents go out to the world as a blockUpdated (and are persisted with
 * the block); the inventory as an inventoryUpdated. Stamped with the
 * authenticated uid by the server; ignored otherwise.
 */
export function createChestTransferRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("chestTransfer"),
      uid: z.string().uuid(),
      /** Integer lattice cell of the chest. */
      position: createBlockCellPositionSchema(z),
      action: z.enum(CHEST_TRANSFER_ACTIONS),
      /** The chest slot (`take`) or inventory slot (`store`); absent for `take_all`. */
      slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1).optional(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      position: true,
      action: true,
      timestamp: true,
    })
    .strict()
    .superRefine((request, ctx): void => {
      if ((request.action === "take_all") !== (request.slot === undefined)) {
        ctx.addIssue({
          code: "custom",
          path: ["slot"],
          message: "A take or a store names its slot; taking everything names none.",
        });
      }
    });
}

export type ChestTransferRequest = zod.infer<
  ReturnType<typeof createChestTransferRequestSchema>
>;
