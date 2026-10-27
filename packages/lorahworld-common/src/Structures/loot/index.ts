// Loot tables — what the world's loot chests (an abandoned castle's, a
// cleared dungeon's hoard) hold.

export { lootTableIds, isLootTableId } from "./LootTable";
export type { LootTableId, ILootTableDefinition, ILootPick } from "./LootTable";
export {
  GRIMOIRE_LOOT_PICK_ITEMS,
  POTION_LOOT_PICK_ITEMS,
  WAND_LOOT_PICK_ITEMS,
} from "./magic-loot";
export {
  LOOT_TABLES,
  getLootTableDefinition,
  listLootTableDefinitions,
} from "./registry";
export { rollLootStacks, rollLootContents, rollLootPicks } from "./roll-loot";
