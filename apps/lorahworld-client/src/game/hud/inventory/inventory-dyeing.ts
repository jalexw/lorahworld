// inventory-dyeing.ts
//
// Dyeing in the inventory menu (see @lorahworld/common/Dyes): with a dye
// picked up (or dragged), a click on — or a drop onto — a garment that
// takes a dye, carried or worn, lays the dye on it (`dyeItem`) instead of
// moving or swapping the two. A garment already that colour asks for
// nothing. Pure, so it can be unit tested without React.

import { canDyeItem, findDyeForItemType, isDyeableItem, type TDyeTarget } from "@lorahworld/common/Dyes";
import type { IInventoryItem } from "@lorahworld/common/Inventory";

/** A dye to lay: which inventory slot it comes from, and what it colours. */
export interface IInventoryDyeAction {
  kind: "dye";
  dye_slot: number;
  target: TDyeTarget;
}

/**
 * What a dye picked up from `dye_slot` does to `target_item`: dye it
 * (`IInventoryDyeAction`), nothing at all (`"keep"` — a garment already that
 * colour: the dye stays in hand), or — for anything that takes no dye, and
 * when the picked stack is no dye — null, the usual move or swap.
 */
export function resolveDyeOnto(
  dye_slot: number,
  dyeStack: IInventoryItem | null | undefined,
  target: TDyeTarget,
  target_item: IInventoryItem | null | undefined,
): IInventoryDyeAction | "keep" | null {
  const dye = dyeStack ? findDyeForItemType(dyeStack.item_type_id) : null;
  if (!dye || !target_item || !isDyeableItem(target_item)) {
    return null;
  }
  if (target.kind === "inventory" && target.slot === dye_slot) {
    return null;
  }
  return canDyeItem(target_item, dye) ? { kind: "dye", dye_slot, target } : "keep";
}

/** Whether a stack is a dye (the menu's "click a garment to dye it" line). */
export function isDyeStack(item: IInventoryItem | null | undefined): boolean {
  return item ? findDyeForItemType(item.item_type_id) !== null : false;
}
