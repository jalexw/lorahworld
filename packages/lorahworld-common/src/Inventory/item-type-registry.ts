import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { itemTypeIds, type ItemTypeId } from "./ItemTypeId";

/** Every item type in the game, keyed by its {@link ItemTypeId}. */
export const ITEM_TYPES: Record<ItemTypeId, ItemTypeDefinition> = {
  tree_stick: {
    item_type_id: "tree_stick",
    display_name: "Tree Stick",
    description: "A sturdy stick fallen from a tree.",
    icon_path: "/items/tree_stick.png",
    use_action: { kind: "melee" },
  },
  fire_staff: {
    item_type_id: "fire_staff",
    display_name: "Fire Staff",
    description: "A gnarled staff crowned with an ember. Casts fireballs.",
    icon_path: "/items/fire_staff.png",
    use_action: { kind: "spell", spell_id: "fireball" },
  },
};

export function getItemTypeDefinition(
  item_type_id: ItemTypeId,
): ItemTypeDefinition {
  const definition: ItemTypeDefinition | undefined = ITEM_TYPES[item_type_id];
  if (!definition) {
    throw new Error(`Unknown item type: ${item_type_id}`);
  }
  return definition;
}

export function listItemTypeDefinitions(): ItemTypeDefinition[] {
  return itemTypeIds.map((item_type_id) =>
    getItemTypeDefinition(item_type_id),
  );
}
