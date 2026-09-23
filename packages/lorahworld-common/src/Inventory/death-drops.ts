// death-drops.ts
//
// Which of a dead player's inventory slots their world's inventory-on-death
// rule makes them drop. Pure: the simulation step (GameState/simulation/
// apply-death-drops.ts) turns the chosen slots into drops on the ground.

import type { InventoryOnDeathSetting } from "@/WorldDefinition";
import type { IInventoryItem } from "./IInventoryItem";
import { isEquipmentItemType } from "./equipment";

/**
 * The indexes of the occupied slots a player loses on death under the rule:
 * none for `keep_all`, every occupied slot for `drop_all`, and for
 * `keep_equipment` the resources (blocks, food, decorations) while weapons,
 * tools and spell foci stay put.
 */
export function selectInventorySlotsDroppedOnDeath(
  slots: readonly (IInventoryItem | null)[],
  inventory_on_death: InventoryOnDeathSetting,
): number[] {
  if (inventory_on_death === "keep_all") {
    return [];
  }
  const dropped: number[] = [];
  slots.forEach((stack: IInventoryItem | null, index: number): void => {
    if (!stack) {
      return;
    }
    if (
      inventory_on_death === "keep_equipment" &&
      isEquipmentItemType(stack.item_type_id)
    ) {
      return;
    }
    dropped.push(index);
  });
  return dropped;
}

export default selectInventorySlotsDroppedOnDeath;
