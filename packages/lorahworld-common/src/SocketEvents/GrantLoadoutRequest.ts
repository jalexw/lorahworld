// GrantLoadoutRequest.ts
//
// The admin `grantLoadout` command (the chat's `/loadout`): max out every one of
// a player's skill trees — every skill learned to its top rank — and hand
// them one of each ability weapon (every staff and the iron sword) with its
// tree's abilities already bound, hotbar slots first. Sent as
// `grantLoadout(request, ack)` and validated as this object; refused for
// players that are not admins. `target` names the player exactly like
// healPlayer's (character name or uid; omitted means the requester). The
// player hears it as a `skillsUpdated` and an `inventoryUpdated`.

import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import { itemTypeIds } from "@/Inventory/ItemTypeId";
import { MAX_ITEM_ABILITY_SLOTS } from "@/Inventory/item-ability-slots";
import { skillIds } from "@/SkillTrees/SkillId";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import type { z as zod } from "zod";
import {
  createAdminCommandTargetSchema,
  createPlayerTargetSchema,
} from "./HealPlayerRequest";

export function createGrantLoadoutRequestSchema(z: typeof zod) {
  return z
    .object({
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) empowers the requesting player."),
    })
    .strict();
}

export type GrantLoadoutRequest = zod.infer<
  ReturnType<typeof createGrantLoadoutRequestSchema>
>;

/**
 * Acknowledgement of a `grantLoadout` command: the trees maxed, the weapons
 * that landed (with their slot and bound abilities) and any that did not
 * fit, or a refusal (with a reason the caller can show the player) when the
 * requester is not an admin or names a player who is not online.
 */
export function createGrantLoadoutResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        skill_trees: z
          .array(z.enum(skillTreeIds))
          .describe("The skill trees now maxed out."),
        weapons: z
          .array(
            z
              .object({
                item_type_id: z.enum(itemTypeIds),
                inventory_slot: z.number().int().min(0).max(INVENTORY_CAPACITY - 1),
                abilities: z.array(z.enum(skillIds)).max(MAX_ITEM_ABILITY_SLOTS),
              })
              .strict(),
          )
          .describe("The weapons that landed in the inventory."),
        not_given: z
          .array(z.enum(itemTypeIds))
          .describe("The weapons that did not fit (the inventory was full)."),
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

export type GrantLoadoutResponse = zod.infer<
  ReturnType<typeof createGrantLoadoutResponseSchema>
>;
