// craft-recipe.ts
//
// Crafting a recipe against an inventory: whether it can be made here and
// now (the station within reach, every ingredient carried, room for what
// it makes), how many times over, and making it — the ingredients taken
// and the output stored, craft after craft until the count is met or the
// next one cannot be. A brew may fill an extra flask (the alchemy tree's
// chance, rolled per craft; an extra that does not fit is not made).
// Pure, with the randomness injected: the server resolves `craftItem`
// with it, the crafting dialog previews with it.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import { addItemToInventory, type InventorySlots } from "@/Inventory/inventory-slots";
import type { ICraftingRecipeDefinition } from "./CraftingRecipeDefinition";
import type { CraftingStationId } from "./CraftingStationId";
import { countIngredientInSlots, takeIngredientFromSlots } from "./crafting-ingredients";

/** Most crafts one request may ask for. */
export const MAX_CRAFT_COUNT = 64 as const satisfies number;

/** Why a recipe cannot be crafted. */
export type TCraftRefusal = "needs_station" | "missing_ingredients" | "no_room";

/** Whether the recipe's station (if it needs one) is among those in reach. */
export function hasCraftingStation(
  recipe: ICraftingRecipeDefinition,
  stations: readonly CraftingStationId[],
): boolean {
  return recipe.station === null || stations.includes(recipe.station);
}

/** How many times over the carried ingredients make the recipe (ignoring room). */
export function countCraftableFromIngredients(
  recipe: ICraftingRecipeDefinition,
  slots: readonly (IInventoryItem | null)[],
): number {
  let crafts: number = Number.POSITIVE_INFINITY;
  for (const ingredient of recipe.ingredients) {
    crafts = Math.min(crafts, Math.floor(countIngredientInSlots(slots, ingredient) / ingredient.quantity));
  }
  return Number.isFinite(crafts) ? crafts : 0;
}

/** One craft's ingredients taken out, or null when one is short. */
function takeIngredients(
  slots: readonly (IInventoryItem | null)[],
  recipe: ICraftingRecipeDefinition,
): InventorySlots | null {
  let next: InventorySlots | null = [...slots];
  for (const ingredient of recipe.ingredients) {
    next = takeIngredientFromSlots(next, ingredient, ingredient.quantity);
    if (!next) {
      return null;
    }
  }
  return next;
}

/** The slots with `quantity` of the output stored, or null when it does not all fit. */
function storeOutput(
  slots: InventorySlots,
  recipe: ICraftingRecipeDefinition,
  quantity: number,
  now: number,
): InventorySlots | null {
  const stored = addItemToInventory(slots, recipe.output.item_type_id, quantity, now);
  return stored.remaining === 0 ? stored.slots : null;
}

export interface ICraftRecipeOptions {
  /** The stations within reach of the crafter. */
  stations: readonly CraftingStationId[];
  /** Chance each craft makes one more of its output (a brew's extra flask). */
  extra_output_chance?: number;
  /** Uniform [0, 1) source for the extra output; injectable for tests. */
  random?: () => number;
  /** Stamped on fresh stacks. */
  now?: number;
}

export interface ICraftRecipeResult {
  /** The inventory after the crafts (unchanged when none was made). */
  slots: InventorySlots;
  /** How many crafts were made. */
  crafted: number;
  /** How many extra outputs came of them. */
  extra: number;
  /** Why no craft (or no further craft) could be made, if one could not. */
  refusal: TCraftRefusal | null;
}

/**
 * Craft the recipe up to `count` times. Each craft takes its ingredients
 * and stores its output; the crafting stops at the first one that cannot
 * be made — the station out of reach, an ingredient short, no room for the
 * output — and reports why. Never mutates `slots`.
 */
export function craftRecipe(
  slots: readonly (IInventoryItem | null)[],
  recipe: ICraftingRecipeDefinition,
  count: number,
  options: ICraftRecipeOptions,
): ICraftRecipeResult {
  let current: InventorySlots = [...slots];
  if (!hasCraftingStation(recipe, options.stations)) {
    return { slots: current, crafted: 0, extra: 0, refusal: "needs_station" };
  }
  const random: () => number = options.random ?? Math.random;
  const extra_chance: number = Math.max(0, options.extra_output_chance ?? 0);
  const now: number = options.now ?? Date.now();
  const wanted: number = Math.max(0, Math.min(MAX_CRAFT_COUNT, Math.floor(count)));
  let crafted = 0;
  let extra = 0;
  let refusal: TCraftRefusal | null = null;
  while (crafted < wanted) {
    const taken = takeIngredients(current, recipe);
    if (!taken) {
      refusal = "missing_ingredients";
      break;
    }
    // A rolled extra is made only when it fits beside the craft's output
    const bonus: boolean = extra_chance > 0 && random() < extra_chance;
    const with_extra: InventorySlots | null = bonus
      ? storeOutput(taken, recipe, recipe.output.quantity + 1, now)
      : null;
    const stored: InventorySlots | null =
      with_extra ?? storeOutput(taken, recipe, recipe.output.quantity, now);
    if (!stored) {
      refusal = "no_room";
      break;
    }
    if (with_extra) {
      extra += 1;
    }
    current = stored;
    crafted += 1;
  }
  return { slots: current, crafted, extra, refusal };
}

/** Why the recipe cannot be crafted even once, or null when it can. */
export function checkCraftRecipe(
  slots: readonly (IInventoryItem | null)[],
  recipe: ICraftingRecipeDefinition,
  stations: readonly CraftingStationId[],
): TCraftRefusal | null {
  const once = craftRecipe(slots, recipe, 1, { stations, extra_output_chance: 0 });
  return once.crafted > 0 ? null : once.refusal;
}

/** How many times over the recipe could be crafted now, room included (at most MAX_CRAFT_COUNT). */
export function getMaxCraftCount(
  slots: readonly (IInventoryItem | null)[],
  recipe: ICraftingRecipeDefinition,
  stations: readonly CraftingStationId[],
): number {
  if (!hasCraftingStation(recipe, stations)) {
    return 0;
  }
  const by_ingredients: number = Math.min(MAX_CRAFT_COUNT, countCraftableFromIngredients(recipe, slots));
  if (by_ingredients === 0) {
    return 0;
  }
  return craftRecipe(slots, recipe, by_ingredients, { stations, extra_output_chance: 0 }).crafted;
}
