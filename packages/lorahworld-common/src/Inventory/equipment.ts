// equipment.ts
//
// Which item types are *equipment* — gear a character wields — as opposed
// to the resources they carry. Derived from the registry's use actions, so a
// new staff or tool counts as gear without a list to maintain.

import type { ItemTypeId } from "./ItemTypeId";
import { getItemTypeDefinition } from "./item-type-registry";

/**
 * True for gear: melee weapons and tools (the `melee` use action), spell
 * foci (`spell`), bows (`bow`), wearables (`equip` — clothing and
 * armour), the hoe (`till`), the shears (`shear`) and the fishing rod
 * (`fish`). Blocks, food, arrows, seeds and anything
 * without a use action are resources. A world's
 * `keep_equipment` inventory-on-death rule keeps exactly these in a dead
 * player's pockets and drops the rest.
 */
export function isEquipmentItemType(item_type_id: ItemTypeId): boolean {
  const action = getItemTypeDefinition(item_type_id).use_action;
  return (
    action?.kind === "melee" ||
    action?.kind === "spell" ||
    action?.kind === "bow" ||
    action?.kind === "equip" ||
    action?.kind === "till" ||
    action?.kind === "shear" ||
    action?.kind === "fish"
  );
}

export default isEquipmentItemType;
