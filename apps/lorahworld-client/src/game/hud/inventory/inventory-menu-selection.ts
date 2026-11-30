import type { IInventoryItem } from "@lorahworld/common/Inventory";
import { resolveDyeOnto, type IInventoryDyeAction } from "./inventory-dyeing";

/**
 * Click-to-move in the inventory menu, Minecraft-style (beside drag and
 * drop, `inventory-drag.ts`): click a stack to pick it up, click a slot to
 * put it down (moving into an empty slot, merging onto a matching stack, or
 * swapping with anything else) — or, with a dye in hand, click a garment
 * that takes a dye to dye it (see `inventory-dyeing.ts`; the dye stays in
 * hand for the next). Pure so it can be unit tested without React.
 */
export interface IInventoryMenuSelectionResult {
  /** The slot now held "in hand" by the cursor, if any. */
  picked: number | null;
  /** A move to send to the server, if the click completed one. */
  move: { from_slot: number; to_slot: number } | null;
  /** A dye to lay, if the click dyed a garment (present only then). */
  dye?: IInventoryDyeAction;
}

export function nextInventoryMenuSelection(
  picked: number | null,
  clicked: number,
  slots: readonly (IInventoryItem | null)[],
): IInventoryMenuSelectionResult {
  if (picked === null) {
    // Nothing in hand: pick up whatever the slot holds (an empty slot is a
    // no-op, there is nothing to carry)
    return { picked: slots[clicked] ? clicked : null, move: null };
  }
  if (picked === clicked) {
    return { picked: null, move: null }; // put it back where it was
  }
  const dyeing = resolveDyeOnto(picked, slots[picked], { kind: "inventory", slot: clicked }, slots[clicked]);
  if (dyeing === "keep") {
    return { picked, move: null }; // already that colour: the dye stays in hand
  }
  if (dyeing) {
    return { picked, move: null, dye: dyeing };
  }
  return { picked: null, move: { from_slot: picked, to_slot: clicked } };
}
