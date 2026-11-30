/**
 * How the crafting dialog and the wiki sort recipes: raw materials, tools
 * and weapons, things to build with, furnishings to make a house a home,
 * things to wear, dyes to colour them with, the stations themselves, home
 * cooking, and potions.
 */
export const craftingCategoryIds = [
  "materials",
  "tools",
  "building",
  "decor",
  "clothing",
  "dyes",
  "stations",
  "cooking",
  "potions",
] as const satisfies readonly string[];

export type CraftingCategoryId = (typeof craftingCategoryIds)[number];

export const CRAFTING_CATEGORY_NAMES: Record<CraftingCategoryId, string> = {
  materials: "Materials",
  tools: "Tools",
  building: "Building",
  decor: "Decor",
  clothing: "Clothing",
  dyes: "Dyes",
  stations: "Stations",
  cooking: "Cooking",
  potions: "Potions",
};
