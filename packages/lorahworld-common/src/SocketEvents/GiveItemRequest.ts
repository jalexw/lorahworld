// GiveItemRequest.ts
//
// The admin `giveItem` command: put items into a player's inventory. Sent as
// `giveItem(request, ack)` and validated as this object, so the server never
// trusts the arguments. The whole exchange is the acknowledgement, which is a
// refusal for players that are not admins.
//
// `target` names the player exactly like healPlayer's (character name or
// uid; omitted means the requester). Items are stacked Minecraft-style into
// the target's inventory and anything that does not fit is reported back
// (never dropped on the ground), so the admin always learns how many
// actually landed.

import { itemTypeIds } from "@/Inventory/ItemTypeId";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import { BULK_ITEM_MAX_STACK_SIZE } from "@/Inventory/item-type-registry";
import type { z as zod } from "zod";
import {
  createAdminCommandTargetSchema,
  createPlayerTargetSchema,
} from "./HealPlayerRequest";

/**
 * The most items one giveItem may hand over: a whole inventory of full
 * stacks. Nothing beyond that could ever fit, so a larger request is a
 * mistake rather than a wish.
 */
export const GIVE_ITEM_MAX_QUANTITY: number =
  INVENTORY_CAPACITY * BULK_ITEM_MAX_STACK_SIZE;

export function createGiveItemRequestSchema(z: typeof zod) {
  return z
    .object({
      item_type_id: z.enum(itemTypeIds).describe("The item type to give."),
      quantity: z
        .number()
        .int()
        .min(1)
        .max(GIVE_ITEM_MAX_QUANTITY)
        .optional()
        .describe("How many to give; omitted means one."),
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) gives to the requesting player."),
    })
    .strict();
}

export type GiveItemRequest = zod.infer<
  ReturnType<typeof createGiveItemRequestSchema>
>;

/**
 * Acknowledgement of a `giveItem` command. Refused (with a reason the caller
 * can show the player) when the requester is not an admin, names a player
 * who is not online, or the target's inventory has no room at all; a
 * partial fit is a success that reports what was left over.
 */
export function createGiveItemResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        item_type_id: z.enum(itemTypeIds),
        given: z
          .number()
          .int()
          .positive()
          .describe("How many items landed in the inventory."),
        remaining: z
          .number()
          .int()
          .nonnegative()
          .describe("How many did not fit."),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type GiveItemResponse = zod.infer<
  ReturnType<typeof createGiveItemResponseSchema>
>;
