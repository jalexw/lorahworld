// item-attributes.ts
//
// What makes one stack of an item type different from another of the same
// type: a wearable's dye and a weapon's bound abilities. Stacks only merge
// when these match, and they are carried along when a stack is thrown,
// spilled on death, and picked back up — a dyed shirt stays dyed and a
// taught staff keeps its spells.

import type { IInventoryItem } from "./IInventoryItem";

export type InventoryItemAttributes = Pick<IInventoryItem, "color" | "abilities">;

/** A stack's attributes, with only the ones it actually has. */
export function getInventoryItemAttributes(
  item: Pick<IInventoryItem, "color" | "abilities">,
): InventoryItemAttributes {
  return {
    ...(item.color !== undefined ? { color: item.color } : {}),
    ...(item.abilities !== undefined && item.abilities.length > 0
      ? { abilities: [...item.abilities] }
      : {}),
  };
}

/** Whether two stacks' attributes match (absent and empty abilities alike). */
export function haveSameInventoryItemAttributes(
  a: InventoryItemAttributes | undefined,
  b: InventoryItemAttributes | undefined,
): boolean {
  if ((a?.color ?? null) !== (b?.color ?? null)) {
    return false;
  }
  const left = a?.abilities ?? [];
  const right = b?.abilities ?? [];
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
