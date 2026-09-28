import type { z as zod } from "zod";
import { skillIds } from "@/SkillTrees/SkillId";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import { MAX_ITEM_ABILITY_SLOTS } from "@/Inventory/item-ability-slots";

/**
 * Client → server request to bind one of the player's learned ability
 * skills to a weapon in their inventory (the inventory menu's abilities
 * panel) — or, with `skill_id: null`, to clear one of its ability slots.
 * Ignored unless the item holds abilities, the slot is one of its slots,
 * and the skill is an ability of the weapon's tree the player has learned
 * (see `ItemAbilities/item-ability-binding.ts`). The bound abilities ride
 * on the item stack; the player hears the change as an `inventoryUpdated`.
 * Stamped with the authenticated uid by the server.
 */
export function createSetItemAbilityRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("setItemAbility"),
      uid: z.string().uuid(),
      /** The inventory slot of the weapon. */
      inventory_slot: z.number().int().nonnegative().lt(INVENTORY_CAPACITY),
      /** Which of the weapon's ability slots, from 0. */
      ability_slot: z.number().int().nonnegative().lt(MAX_ITEM_ABILITY_SLOTS),
      /** The ability skill to bind there, or null to clear the slot. */
      skill_id: z.enum(skillIds).nullable(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      inventory_slot: true,
      ability_slot: true,
      skill_id: true,
      timestamp: true,
    })
    .strict();
}

export type SetItemAbilityRequest = zod.infer<
  ReturnType<typeof createSetItemAbilityRequestSchema>
>;
