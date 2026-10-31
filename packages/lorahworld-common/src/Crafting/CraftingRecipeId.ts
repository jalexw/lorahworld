/**
 * Every crafting recipe. Ids travel on the wire (`craftItem.recipe_id`);
 * the order is the crafting dialog's and the wiki's within a category.
 */
export const craftingRecipeIds = [
  // Materials
  "tree_sticks",
  "glass_flasks",
  // Tools
  "stone_axe",
  "hoe",
  "arrows",
  "torches",
  // Building
  "campfire",
  "oak_planks",
  "chest",
  "stone_bricks",
  "cobblestone",
  "stone_stairs",
  "stone_battlement",
  "oak_fence",
  // Stations
  "workbench",
  "alchemy_table",
  // Potions
  "healing_potion",
  "greater_healing_potion",
  "mana_potion",
  "swiftness_potion",
  "featherfall_potion",
  "water_walking_potion",
  "water_breathing_potion",
  "stoneskin_potion",
  "might_potion",
  "clarity_potion",
  "shadows_potion",
  "glowing_potion",
  "warding_potion",
] as const satisfies readonly string[];

export type CraftingRecipeId = (typeof craftingRecipeIds)[number];

export function isCraftingRecipeId(value: unknown): value is CraftingRecipeId {
  return (
    typeof value === "string" && (craftingRecipeIds as readonly string[]).includes(value)
  );
}
