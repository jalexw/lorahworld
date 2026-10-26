import type { z as zod } from "zod";
import { craftingRecipeIds } from "@/Crafting/CraftingRecipeId";
import { MAX_CRAFT_COUNT } from "@/Crafting/craft-recipe";

/**
 * Client → server request to craft a recipe (the crafting dialog) up to
 * `count` times over: each craft takes the recipe's ingredients out of
 * the player's inventory and stores what it makes, as long as the
 * recipe's station (if it needs one) is within reach, every ingredient is
 * carried and the output fits — the crafting stops at the first craft
 * that cannot be made. A brew at an alchemy table trains alchemy and may
 * fill an extra flask. Stamped with the authenticated uid by the server;
 * ignored for the dead and when not one craft can be made.
 */
export function createCraftItemRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("craftItem"),
      uid: z.string().uuid(),
      recipe_id: z.enum(craftingRecipeIds),
      count: z.number().int().min(1).max(MAX_CRAFT_COUNT),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      recipe_id: true,
      count: true,
      timestamp: true,
    })
    .strict();
}

export type CraftItemRequest = zod.infer<ReturnType<typeof createCraftItemRequestSchema>>;
