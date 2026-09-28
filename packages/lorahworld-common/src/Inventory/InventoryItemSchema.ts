import type { z as zod } from "zod";
import { itemTypeIds } from "./ItemTypeId";
import { INVENTORY_CAPACITY } from "./InventoryCapacity";
import { MAX_ITEM_ABILITY_SLOTS } from "./item-ability-slots";
import { skillIds } from "@/SkillTrees/SkillId";

/** Wire/state schema for one item stack (see {@link IInventoryItem}). */
export function createInventoryItemSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("item"),
      item_id: z.string().uuid(),
      created_at: z.number().nonnegative(),
      item_type_id: z.enum(itemTypeIds),
      quantity: z.number().int().positive(),
      color: z
        .string()
        .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid hex color!")
        .optional(),
      abilities: z
        .array(z.enum(skillIds))
        .max(MAX_ITEM_ABILITY_SLOTS)
        .refine(
          (abilities) => new Set(abilities).size === abilities.length,
          "An ability can only be bound to a weapon once!",
        )
        .optional(),
    })
    .required({
      type: true,
      item_id: true,
      created_at: true,
      item_type_id: true,
      quantity: true,
    })
    .strict();
}

/**
 * A whole inventory: exactly {@link INVENTORY_CAPACITY} slots, empty ones
 * null. The first {@link HOTBAR_SLOT_COUNT} slots are the hotbar.
 */
export function createInventorySlotsSchema(z: typeof zod) {
  return createInventoryItemSchema(z)
    .nullable()
    .array()
    .length(INVENTORY_CAPACITY);
}

/** A player's inventory as stored in the server game state. */
export function createInventoryStateSchema(z: typeof zod) {
  return z
    .object({
      slots: createInventorySlotsSchema(z),
    })
    .required({ slots: true })
    .strict();
}

export type InventoryState = zod.infer<
  ReturnType<typeof createInventoryStateSchema>
>;
