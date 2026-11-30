/**
 * Every dye there is. A dye is data — the colour it lays on cloth — and
 * each one is an item (`Inventory/dye-item-types.ts`, the dye's
 * `item_type_id`), ground by hand from flowers and plants or mixed from
 * two other dyes (`@/Crafting/recipes/dye-recipes.ts`). Dyeing is laying
 * one on a garment that takes a dye (see `dyeing.ts`): the inventory menu,
 * the server and the wiki walk the registry, so a new colour is an id
 * here, a definition, its item and a recipe.
 */
export const dyeIds = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "white",
  "brown",
  "black",
] as const satisfies readonly string[];

export type DyeId = (typeof dyeIds)[number];

export function isDyeId(value: unknown): value is DyeId {
  return typeof value === "string" && (dyeIds as readonly string[]).includes(value);
}
