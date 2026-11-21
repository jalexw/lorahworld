import type { ILootTableDefinition } from "./LootTable";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { GRIMOIRE_LOOT_PICK_ITEMS, WAND_LOOT_PICK_ITEMS } from "./magic-loot";

/**
 * The lord's hoard, in the chest at the head of an abandoned castle's great
 * hall: arms and armour left behind when the castle fell — a sword, a
 * battleaxe, a bow, a staff or a wand now and then, and sometimes one of
 * the grimoires advanced spells are learned from — with arrows and
 * provisions, and now and then a princess's finery: a crown, a tiara or a
 * gown.
 */
const PRINCESS_FINERY_PICK_ITEMS = [
  "princess_crown",
  "tiara",
  "ball_gown",
  "starlight_gown",
] as const satisfies readonly ItemTypeId[];

export const CASTLE_TREASURE_LOOT: ILootTableDefinition = {
  loot_table_id: "castle_treasure",
  display_name: "Castle Treasure Chest",
  description:
    "The chest at the head of an abandoned castle's great hall, where its lord kept what mattered: a sword, a battleaxe or a bow, sometimes a wizard's staff or wand — or a grimoire — a piece of iron armour, good leathers, arrows and provisions — and sometimes a princess's crown, tiara or gown.",
  entries: [
    { item_type_id: "arrow", chance: 0.85, quantity: [12, 32] },
    { item_type_id: "iron_sword", chance: 0.45 },
    { item_type_id: "iron_battleaxe", chance: 0.3 },
    { item_type_id: "longbow", chance: 0.25 },
    { item_type_id: "stone_axe", chance: 0.3 },
    { item_type_id: "fire_staff", chance: 0.1 },
    { item_type_id: "water_staff", chance: 0.1 },
    { item_type_id: "wind_staff", chance: 0.1 },
    { item_type_id: "earth_staff", chance: 0.1 },
    { item_type_id: "healing_staff", chance: 0.1 },
    { item_type_id: "leather_tunic", chance: 0.3 },
    { item_type_id: "leather_trousers", chance: 0.25 },
    { item_type_id: "wizard_hat", chance: 0.1 },
    { item_type_id: "wizard_robe", chance: 0.08 },
    { item_type_id: "iron_helmet", chance: 0.2 },
    { item_type_id: "iron_cuirass", chance: 0.15 },
    { item_type_id: "iron_greaves", chance: 0.15 },
    { item_type_id: "iron_boots", chance: 0.2 },
    { item_type_id: "leather_boots", chance: 0.25 },
    { item_type_id: "honey", chance: 0.5, quantity: [1, 4] },
    { item_type_id: "meat", chance: 0.5, quantity: [2, 6] },
  ],
  picks: [
    { label: "a wand", item_type_ids: WAND_LOOT_PICK_ITEMS, chance: 0.3 },
    { label: "a grimoire", item_type_ids: GRIMOIRE_LOOT_PICK_ITEMS, chance: 0.35 },
    { label: "a princess's finery", item_type_ids: PRINCESS_FINERY_PICK_ITEMS, chance: 0.3 },
  ],
};

export default CASTLE_TREASURE_LOOT;
