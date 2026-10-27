/**
 * How the crafting dialog and the wiki sort recipes: raw materials, tools
 * and weapons, things to build with, the stations themselves, and potions.
 */
export const craftingCategoryIds = [
  "materials",
  "tools",
  "building",
  "stations",
  "potions",
] as const satisfies readonly string[];

export type CraftingCategoryId = (typeof craftingCategoryIds)[number];

export const CRAFTING_CATEGORY_NAMES: Record<CraftingCategoryId, string> = {
  materials: "Materials",
  tools: "Tools",
  building: "Building",
  stations: "Stations",
  potions: "Potions",
};
