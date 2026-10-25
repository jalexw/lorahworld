import type { z as zod } from "zod";
import { createBlockCellPositionSchema } from "@/Blocks/Block";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";

/**
 * What a chest transfer does: `take` a chest slot's stack into the
 * inventory, `store` an inventory slot's stack in the chest, `take_all`
 * (everything that fits, slot by slot), or `move` a stack from one chest
 * slot to another.
 */
export const CHEST_TRANSFER_ACTIONS = ["take", "store", "take_all", "move"] as const;

export type ChestTransferAction = (typeof CHEST_TRANSFER_ACTIONS)[number];

/**
 * Client → server request to move items between a chest (any container
 * block) and the player's own inventory — what clicking and dragging in the
 * chest dialog does. `slot` names the chest slot to take from or move, or
 * the inventory slot to store; `take_all` names none. `to_slot` puts the
 * stack down on a chosen slot — the inventory slot a `take` lands in, the
 * chest slot a `store` or a `move` does — moving, merging onto a matching
 * stack or swapping like `moveInventoryItem`; without it a take or a store
 * goes wherever it fits (a `move` always names one). Within reach of the
 * chest only, and only as much as fits: the rest stays where it was. The
 * chest's new contents go out to the world as a blockUpdated (and are
 * persisted with the block); the inventory as an inventoryUpdated. Stamped
 * with the authenticated uid by the server; ignored otherwise.
 */
export function createChestTransferRequestSchema(z: typeof zod) {
  const slotSchema = z.number().int().min(0).max(INVENTORY_CAPACITY - 1);
  return z
    .object({
      type: z.literal("chestTransfer"),
      uid: z.string().uuid(),
      /** Integer lattice cell of the chest. */
      position: createBlockCellPositionSchema(z),
      action: z.enum(CHEST_TRANSFER_ACTIONS),
      /** The chest slot (`take`, `move`) or inventory slot (`store`); absent for `take_all`. */
      slot: slotSchema.optional(),
      /** Where the stack is put down: an inventory slot (`take`) or a chest slot (`store`, `move`). */
      to_slot: slotSchema.optional(),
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
          message: "A take, a store or a move names its slot; taking everything names none.",
        });
      }
      if (request.action === "take_all" && request.to_slot !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["to_slot"],
          message: "Taking everything puts nothing down on a chosen slot.",
        });
      }
      if (request.action === "move" && request.to_slot === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["to_slot"],
          message: "A move names the chest slot it goes to.",
        });
      }
    });
}

export type ChestTransferRequest = zod.infer<
  ReturnType<typeof createChestTransferRequestSchema>
>;
