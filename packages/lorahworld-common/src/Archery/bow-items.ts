import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import type { BowDefinition } from "./BowDefinition";
import { getBowDefinition } from "./bows";

/** The bow an item type draws, or null for anything that is not a bow. */
export function getBowForItemType(item_type_id: ItemTypeId): BowDefinition | null {
  const action = getItemTypeDefinition(item_type_id).use_action;
  return action?.kind === "bow" ? getBowDefinition(action.bow_id) : null;
}
