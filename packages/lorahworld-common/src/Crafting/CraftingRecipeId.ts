/**
 * Every crafting recipe. Ids travel on the wire (`craftItem.recipe_id`);
 * the order is the crafting dialog's and the wiki's within a category.
 */
export const craftingRecipeIds = [
  // Materials
  "tree_sticks",
  "glass_flasks",
  "woodpile_sticks",
  // Tools
  "stone_axe",
  "stone_pickaxe",
  "hoe",
  "arrows",
  "torches",
  "shears",
  // Building
  "campfire",
  "oak_planks",
  "chest",
  "stone_bricks",
  "cobblestone",
  "stone_stairs",
  "stone_battlement",
  "oak_fence",
  "cherry_planks",
  "birch_planks",
  "pine_planks",
  "oak_stairs",
  "thatch",
  "thatch_stairs",
  "clay_bricks",
  "plaster",
  "timber_frame",
  "glass_window",
  "barrel",
  "mossy_stone_bricks",
  "cracked_stone_bricks",
  "chiseled_stone_bricks",
  "arrow_slit",
  "hedge",
  // Decor
  "hay_bale",
  "bookshelf",
  "woven_rug",
  "flower_pot",
  "lantern",
  "oak_table",
  "oak_chair",
  "fountain",
  "pantry_shelf",
  "crockery_dresser",
  "patchwork_quilt",
  "picnic_blanket",
  "candles",
  "picnic_basket",
  "tea_table",
  "rose_trellis",
  "white_picket_fence",
  "weapon_rack",
  "bed",
  "crate",
  "woodpile",
  // Clothing
  "flower_crown",
  "knit_cap",
  // Dyes
  "red_dye",
  "orange_dye",
  "yellow_dye",
  "green_dye",
  "blue_dye",
  "purple_dye",
  "pink_dye",
  "white_dye",
  "brown_dye",
  "black_dye",
  // Stations
  "workbench",
  "alchemy_table",
  // Cooking
  "bread",
  "berry_tart",
  "pumpkin_pie",
  "mushroom_stew",
  "roast_meat",
  "honey_cake",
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
  // Fishing: the rod, grilled fish and the pufferfish's water breathing
  // draught (see recipes/fishing-recipes.ts)
  "fishing_rod",
  "grilled_fish",
  "pufferfish_water_breathing_potion",
] as const satisfies readonly string[];

export type CraftingRecipeId = (typeof craftingRecipeIds)[number];

export function isCraftingRecipeId(value: unknown): value is CraftingRecipeId {
  return (
    typeof value === "string" && (craftingRecipeIds as readonly string[]).includes(value)
  );
}
