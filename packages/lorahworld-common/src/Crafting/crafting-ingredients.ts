// crafting-ingredients.ts
//
// Reading a recipe's ingredients against an inventory: which items one
// accepts, how many of them a crafter carries, and taking them out. Taking
// draws on the backpack before the hotbar (the last slot first), so the
// stack in hand is the last to go. Pure: every function returns new slots.

import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { InventorySlots } from "@/Inventory/inventory-slots";
import { getCraftingMaterialGroup } from "./CraftingMaterialGroup";
import { isGroupIngredient, type TCraftingIngredient } from "./CraftingRecipeDefinition";

/** The items an ingredient accepts: its one item, or its group's. */
export function getIngredientItemTypeIds(ingredient: TCraftingIngredient): readonly ItemTypeId[] {
  return isGroupIngredient(ingredient)
    ? getCraftingMaterialGroup(ingredient.group_id).item_type_ids
    : [ingredient.item_type_id];
}

/** How many items the slots hold that the ingredient accepts. */
export function countIngredientInSlots(
  slots: readonly (IInventoryItem | null)[],
  ingredient: TCraftingIngredient,
): number {
  const accepted: readonly ItemTypeId[] = getIngredientItemTypeIds(ingredient);
  let count = 0;
  for (const item of slots) {
    if (item && accepted.includes(item.item_type_id)) {
      count += item.quantity;
    }
  }
  return count;
}

/**
 * Take `quantity` accepted items out of the slots, last slot first.
 * Returns null (nothing taken) when they do not hold that many.
 */
export function takeIngredientFromSlots(
  slots: readonly (IInventoryItem | null)[],
  ingredient: TCraftingIngredient,
  quantity: number,
): InventorySlots | null {
  if (countIngredientInSlots(slots, ingredient) < quantity) {
    return null;
  }
  const accepted: readonly ItemTypeId[] = getIngredientItemTypeIds(ingredient);
  const next: InventorySlots = [...slots];
  let owed: number = quantity;
  for (let index = next.length - 1; index >= 0 && owed > 0; index--) {
    const item = next[index];
    if (!item || !accepted.includes(item.item_type_id)) {
      continue;
    }
    const taken: number = Math.min(owed, item.quantity);
    next[index] = taken === item.quantity ? null : { ...item, quantity: item.quantity - taken };
    owed -= taken;
  }
  return next;
}
