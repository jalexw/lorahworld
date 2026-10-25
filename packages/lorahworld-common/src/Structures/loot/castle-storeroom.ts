import type { ILootTableDefinition } from "./LootTable";

/**
 * A garrison's stores, in the chests tucked into an abandoned castle's
 * courtyard corners and hall: arrows, food and seed grain, torches, a few
 * tools and clothes, and the odd stack of the castle's own stone.
 */
export const CASTLE_STOREROOM_LOOT: ILootTableDefinition = {
  loot_table_id: "castle_storeroom",
  display_name: "Castle Storeroom Chest",
  description:
    "A chest of the garrison's stores, left in a courtyard corner or along the hall: arrows, food and seed grain, torches, tools, plain clothes and building stone.",
  entries: [
    { item_type_id: "arrow", chance: 0.6, quantity: [4, 16] },
    { item_type_id: "hunting_bow", chance: 0.15 },
    { item_type_id: "meat", chance: 0.45, quantity: [1, 4] },
    { item_type_id: "berries", chance: 0.45, quantity: [3, 10] },
    { item_type_id: "wheat", chance: 0.4, quantity: [2, 8] },
    { item_type_id: "wheat_seeds", chance: 0.4, quantity: [2, 6] },
    { item_type_id: "hoe", chance: 0.15 },
    { item_type_id: "stone_axe", chance: 0.12 },
    { item_type_id: "tree_stick", chance: 0.3, quantity: [1, 3] },
    { item_type_id: "cloth_shirt", chance: 0.15 },
    { item_type_id: "cloth_pants", chance: 0.15 },
    { item_type_id: "straw_hat", chance: 0.12 },
    { item_type_id: "campfire", chance: 0.2 },
    { item_type_id: "torch", chance: 0.5, quantity: [2, 6] },
    { item_type_id: "stone_bricks", chance: 0.3, quantity: [4, 16] },
  ],
};

export default CASTLE_STOREROOM_LOOT;
