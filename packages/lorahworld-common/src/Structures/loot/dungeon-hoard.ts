import type { ILootTableDefinition } from "./LootTable";
import {
  GRIMOIRE_LOOT_PICK_ITEMS,
  POTION_LOOT_PICK_ITEMS,
  WAND_LOOT_PICK_ITEMS,
} from "./magic-loot";

/**
 * The hoard a cleared dungeon leaves beside its way out: always a grimoire
 * (now and then two), often a wand and a potion, and the dead's gear and
 * stores.
 */
export const DUNGEON_HOARD_LOOT: ILootTableDefinition = {
  loot_table_id: "dungeon_hoard",
  display_name: "Dungeon Hoard",
  description:
    "The chest that appears beside a dungeon's way out once it is cleared: always a grimoire — sometimes two — often a wand and a potion, and the arms and stores of the fallen.",
  entries: [
    { item_type_id: "arrow", chance: 0.6, quantity: [8, 24] },
    { item_type_id: "meat", chance: 0.5, quantity: [2, 5] },
    { item_type_id: "honey", chance: 0.35, quantity: [1, 3] },
    { item_type_id: "iron_sword", chance: 0.15 },
    { item_type_id: "iron_battleaxe", chance: 0.1 },
    { item_type_id: "longbow", chance: 0.1 },
    { item_type_id: "fire_staff", chance: 0.06 },
    { item_type_id: "water_staff", chance: 0.06 },
    { item_type_id: "wind_staff", chance: 0.06 },
    { item_type_id: "earth_staff", chance: 0.06 },
    { item_type_id: "healing_staff", chance: 0.06 },
    { item_type_id: "wizard_hat", chance: 0.15 },
    { item_type_id: "wizard_robe", chance: 0.1 },
    { item_type_id: "leather_tunic", chance: 0.2 },
    { item_type_id: "iron_helmet", chance: 0.12 },
    { item_type_id: "iron_cuirass", chance: 0.08 },
    { item_type_id: "iron_greaves", chance: 0.08 },
    { item_type_id: "iron_boots", chance: 0.12 },
  ],
  picks: [
    { label: "a grimoire", item_type_ids: GRIMOIRE_LOOT_PICK_ITEMS, chance: 1 },
    { label: "a second grimoire", item_type_ids: GRIMOIRE_LOOT_PICK_ITEMS, chance: 0.2 },
    { label: "a wand", item_type_ids: WAND_LOOT_PICK_ITEMS, chance: 0.5 },
    { label: "a potion", item_type_ids: POTION_LOOT_PICK_ITEMS, chance: 0.6 },
    { label: "a second potion", item_type_ids: POTION_LOOT_PICK_ITEMS, chance: 0.3 },
  ],
};

/**
 * The Demon King's own hoard, beside the way out of his castle once he
 * falls: grimoires by the armful, a wand, and the arms of his court.
 */
export const DEMON_KING_HOARD_LOOT: ILootTableDefinition = {
  loot_table_id: "demon_king_hoard",
  display_name: "The Demon King's Hoard",
  description:
    "The chest that appears beside the way out of the Demon King's Castle once he falls: two grimoires at least, often a third, a wand, a potion or two, and the finest arms and armour of his court.",
  entries: [
    { item_type_id: "arrow", chance: 0.8, quantity: [16, 32] },
    { item_type_id: "iron_sword", chance: 0.5 },
    { item_type_id: "iron_battleaxe", chance: 0.4 },
    { item_type_id: "longbow", chance: 0.3 },
    { item_type_id: "fire_staff", chance: 0.25 },
    { item_type_id: "wizard_hat", chance: 0.3 },
    { item_type_id: "wizard_robe", chance: 0.3 },
    { item_type_id: "iron_helmet", chance: 0.4 },
    { item_type_id: "iron_cuirass", chance: 0.35 },
    { item_type_id: "iron_greaves", chance: 0.35 },
    { item_type_id: "iron_boots", chance: 0.4 },
    { item_type_id: "meat", chance: 0.6, quantity: [3, 8] },
    { item_type_id: "honey", chance: 0.5, quantity: [2, 5] },
  ],
  picks: [
    { label: "a grimoire", item_type_ids: GRIMOIRE_LOOT_PICK_ITEMS, chance: 1 },
    { label: "a second grimoire", item_type_ids: GRIMOIRE_LOOT_PICK_ITEMS, chance: 1 },
    { label: "a third grimoire", item_type_ids: GRIMOIRE_LOOT_PICK_ITEMS, chance: 0.5 },
    { label: "a wand", item_type_ids: WAND_LOOT_PICK_ITEMS, chance: 1 },
    { label: "a potion", item_type_ids: POTION_LOOT_PICK_ITEMS, chance: 1 },
    { label: "a second potion", item_type_ids: POTION_LOOT_PICK_ITEMS, chance: 0.6 },
  ],
};
