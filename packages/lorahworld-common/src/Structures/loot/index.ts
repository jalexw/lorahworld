// Loot tables — what the world's loot chests (an abandoned castle's) hold.

export { lootTableIds, isLootTableId } from "./LootTable";
export type { LootTableId, ILootTableDefinition } from "./LootTable";
export {
  LOOT_TABLES,
  getLootTableDefinition,
  listLootTableDefinitions,
} from "./registry";
export { rollLootStacks, rollLootContents } from "./roll-loot";
