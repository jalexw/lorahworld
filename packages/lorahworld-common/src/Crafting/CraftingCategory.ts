/**
 * How the crafting dialog and the wiki sort recipes: raw materials, tools
 * and weapons, things to build with, furnishings to make a house a home,
 * things to wear, the stations themselves, home cooking, and potions.
 */
export const craftingCategoryIds = [
  "materials",
  "tools",
  "building",
  "decor",
  "clothing",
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
  stations: "Stations",
  cooking: "Cooking",
  potions: "Potions",
};
